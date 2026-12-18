import sharp from 'sharp';
import { checkExt, createNewAssetAt } from '../core/index.js';
import { compressGpuTextures } from './utils/compressGpuTextures.js';
import { compressSharp } from './utils/compressSharp.js';
import { resolveOptions } from './utils/resolveOptions.js';

import type { AstcOptions, EtcOptions } from 'gpu-tex-enc';
import type { AvifOptions, JpegOptions, PngOptions, WebpOptions } from 'sharp';
import type { Asset, AssetPipe, PluginOptions } from '../core/index.js';

type CompressJpgOptions = Omit<JpegOptions, 'force'>;
type CompressWebpOptions = Omit<WebpOptions, 'force'>;
type CompressAvifOptions = Omit<AvifOptions, 'force'>;
type CompressPngOptions = Omit<PngOptions, 'force'>;

/** Options for bc7enc, which writes the `.bc7.dds` files. */
export interface CompressBc7Options {
    /**
     * Encoder quality, from 0 (fastest) to 6 (highest) (bc7enc `-u`).
     * @default 6
     */
    quality?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
    /**
     * RDO lambda: lower is higher quality and larger compressed files, try 0.1 to 4 (bc7enc `-z`).
     * `false` turns RDO off.
     * @default 0.1
     */
    rdo?: number | false;
    /** Use perceptual colour metrics instead of linear RGB (bc7enc `-s`). */
    perceptual?: boolean;
    /**
     * More bc7enc flags, passed after the ones the options above set. Run `bc7enc` without arguments to list them.
     * Set without any other option, they replace the default flags instead.
     */
    options?: string[];
}

/** Options for astcenc, which writes the `.astc.ktx` files. */
export interface CompressAstcOptions {
    /**
     * Block size: larger blocks give smaller files at lower quality, from 8 bits per pixel at `4x4`.
     * @default '4x4'
     */
    blocksize?: AstcOptions['blocksize'];
    /**
     * Search effort: `exhaustive` is the slowest, and `medium` or above is recommended for production.
     * @default 'exhaustive'
     */
    quality?: AstcOptions['quality'];
    /**
     * Colour profile: `cl` LDR linear, `cs` LDR sRGB, `ch` HDR RGB with LDR alpha, `cH` HDR RGBA.
     * @default 'cl'
     */
    colorProfile?: AstcOptions['colorProfile'];
    /** astcenc flags: run `astcenc -help` to list them. They replace the default, `-silent`. */
    options?: string[];
}

/** Options for basisu, which writes the `.basis.ktx2` files, in either mode. */
interface CompressBasisModeOptions {
    /** Generate mipmaps in the file (basisu `-mipmap`). */
    mipmaps?: boolean;
    /** The image holds linear data rather than sRGB colours, as a normal map does (basisu `-linear`). */
    linear?: boolean;
    /**
     * More basisu flags, passed after the ones the options above set. Run `basisu` without arguments to list them.
     * Set without any other option, they replace the default flags instead.
     */
    options?: string[];
}

/** UASTC: high quality, larger files. */
export interface CompressBasisUastcOptions extends CompressBasisModeOptions {
    /** @default 'UASTC' */
    type?: 'UASTC';
    /**
     * Encoding level, from 0 (fastest) to 4 (slowest, highest quality) (basisu `-uastc_level`).
     * @default 4
     */
    level?: 0 | 1 | 2 | 3 | 4;
    /**
     * RDO lambda: lower is higher quality and larger compressed files, try 0.25 to 10 (basisu `-uastc_rdo_l`).
     * `false` turns RDO off.
     * @default 0.75
     */
    rdo?: number | false;
    /**
     * Zstandard supercompression: `true` at basisu's level (6), a level, or `false` to store the data uncompressed
     * (basisu `-ktx2_zstandard_level`, `-ktx2_no_zstandard`).
     * @default false
     */
    zstandard?: boolean | number;
}

/** ETC1S: much smaller files, lower quality. */
export interface CompressBasisEtc1sOptions extends CompressBasisModeOptions {
    type: 'ETC1S';
    /**
     * Quality, from 1 to 255: higher is better quality, larger files and slower (basisu `-q`).
     * @default 128
     */
    quality?: number;
    /**
     * Speed against quality, from 0 to 6: higher is much slower and slightly better (basisu `-comp_level`).
     * @default 1
     */
    compressionLevel?: number;
}

export type CompressBasisOptions = CompressBasisUastcOptions | CompressBasisEtc1sOptions;

/** Options for EtcTool, which writes the `.etc.ktx` files, in ETC2 RGBA8. */
export interface CompressEtcOptions {
    /**
     * Effort, from 0 to 100.
     * @default 100
     */
    effort?: number;
    /** @default 'rgbx' */
    errormetric?: EtcOptions['errormetric'];
    /** EtcTool flags: run `EtcTool -help` to list them. They replace the default, `-j` with one thread per CPU. */
    options?: string[];
}

export interface CompressOptions extends PluginOptions {
    png?: CompressPngOptions | boolean | 'skip';
    webp?: CompressWebpOptions | boolean;
    avif?: CompressAvifOptions | boolean;
    jpg?: CompressJpgOptions | boolean | 'skip';
    /** BC7 `.bc7.dds` files, for desktop GPUs. */
    bc7?: CompressBc7Options | boolean;
    /** ASTC `.astc.ktx` files, for mobile GPUs. */
    astc?: CompressAstcOptions | boolean;
    /** Basis Universal `.basis.ktx2` files, in UASTC (the default) or ETC1S, transcoded on load for any GPU. */
    basis?: CompressBasisOptions | boolean;
    /** ETC2 `.etc.ktx` files, for mobile GPUs. */
    etc?: CompressEtcOptions | boolean;
}

export interface CompressImageData {
    format: '.avif' | '.png' | '.webp' | '.jpg' | '.jpeg';
    resolution: number;
    sharpImage: sharp.Sharp;
}

export interface CompressImageDataResult {
    format: CompressImageData['format'] | '.bc7.dds' | '.astc.ktx' | '.basis.ktx2' | '.etc.ktx';
    resolution: number;
    buffer: Buffer;
}

export type CompressTags = 'nc';

export function compress(options: CompressOptions = {}): AssetPipe<CompressOptions, CompressTags> {
    const compress = resolveOptions<CompressOptions>(options, {
        png: true,
        jpg: true,
        webp: true,
        avif: false,
        bc7: false,
        astc: false,
        basis: false,
        etc: false,
    });

    if (compress) {
        compress.jpg = resolveOptions<CompressJpgOptions | 'skip'>(compress.jpg, {});
        compress.png = resolveOptions<CompressPngOptions | 'skip'>(compress.png, {
            quality: 90,
        });
        compress.webp = resolveOptions<CompressWebpOptions>(compress.webp, {
            quality: 80,
            alphaQuality: 80,
        });
        compress.avif = resolveOptions<CompressAvifOptions>(compress.avif, {});

        compress.bc7 = resolveOptions<CompressBc7Options>(compress.bc7, {});

        compress.astc = resolveOptions<CompressAstcOptions>(compress.astc, {});

        compress.basis = resolveOptions<CompressBasisOptions>(compress.basis, {});

        compress.etc = resolveOptions<CompressEtcOptions>(compress.etc, {});
    }

    return {
        folder: true,
        name: 'compress',
        defaultOptions: {
            ...compress,
        },
        tags: {
            nc: 'nc',
        },
        test(asset: Asset, options) {
            return options && checkExt(asset.path, '.png', '.jpg', '.jpeg') && !asset.allMetaData[this.tags!.nc];
        },
        async transform(asset: Asset, options) {
            const shouldCompress = compress && !asset.metaData[this.tags!.nc];

            if (!shouldCompress) {
                return [];
            }

            try {
                const image: CompressImageData = {
                    format: asset.extension as CompressImageData['format'],
                    resolution: 1,
                    sharpImage: sharp(asset.buffer),
                };

                const processedImages: CompressImageDataResult[] = [
                    ...(await compressSharp(image, options)),
                    ...(await compressGpuTextures(image, options)),
                ];

                const newAssets = processedImages.map((data) => {
                    const end = `${data.format}`;
                    const filename = asset.filename.replace(/\.[^/.]+$/, end);

                    const newAsset = createNewAssetAt(asset, filename);

                    newAsset.buffer = data.buffer;

                    return newAsset;
                });

                // ensure that the original image is passed through if it is not compressed by png/jpg options
                if (
                    (image.format === '.png' && !options.png) ||
                    ((image.format === '.jpg' || image.format === '.jpeg') && !options.jpg)
                ) {
                    newAssets.push(asset);
                }

                return newAssets;
            } catch (error) {
                throw new Error(`[AssetPack][compress] Failed to compress image: ${asset.path} - ${error}`);
            }
        },
    };
}
