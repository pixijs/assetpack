import type { CompressBasisOptions, CompressBc7Options } from '../compress.js';

// with no option set, gpu-tex-enc keeps its own default flags, and `options` set alone replace them, as they
// did before the other options existed
function hasOptionsBeyondFlags(options: object) {
    return Object.entries(options).some(([key, value]) => key !== 'options' && value !== undefined);
}

/**
 * The basisu flags for the given options, or `undefined` for gpu-tex-enc's defaults:
 * `-uastc_level 4 -uastc_rdo_l 0.75 -ktx2_no_zstandard`.
 */
export function basisArgs(options: CompressBasisOptions): string[] | undefined {
    // gpu-tex-enc pushes its own flags onto the array it is given
    if (!hasOptionsBeyondFlags(options)) return options.options && [...options.options];

    const args: string[] = [];

    if (options.type === 'ETC1S') {
        if (options.quality !== undefined) args.push('-q', `${options.quality}`);
        if (options.compressionLevel !== undefined) args.push('-comp_level', `${options.compressionLevel}`);
    } else {
        const { level = 4, rdo = 0.75, zstandard = false } = options;

        args.push('-uastc_level', `${level}`);
        if (rdo !== false) args.push('-uastc_rdo_l', `${rdo}`);
        if (zstandard === false) args.push('-ktx2_no_zstandard');
        else if (zstandard !== true) args.push('-ktx2_zstandard_level', `${zstandard}`);
    }

    if (options.mipmaps) args.push('-mipmap');
    if (options.linear) args.push('-linear');

    return [...args, ...(options.options ?? [])];
}

/**
 * The bc7enc flags for the given options, or `undefined` for gpu-tex-enc's defaults:
 * `-zc8192 -z.1 -hr32 -o -q`.
 */
export function bc7Args(options: CompressBc7Options): string[] | undefined {
    if (!hasOptionsBeyondFlags(options)) return options.options;

    const { quality, rdo = 0.1, perceptual } = options;
    const args = ['-hr32', '-o', '-q'];

    if (quality !== undefined) args.push(`-u${quality}`);
    // -zc is the window RDO looks back over
    if (rdo !== false) args.push(`-z${rdo}`, '-zc8192');
    if (perceptual) args.push('-s');

    return [...args, ...(options.options ?? [])];
}
