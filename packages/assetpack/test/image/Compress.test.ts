import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AssetPack } from '../../src/core/index.js';
import { compress } from '../../src/image/compress.js';
import { assetPath, createFolder, getCacheDir, getInputDir, getOutputDir } from '../utils/index.js';

import type { CompressOptions } from '../../src/image/compress.js';

const pkg = 'image';

describe('Compress', () => {
    it('should compress png', async () => {
        const testName = 'compress-png';
        const inputDir = getInputDir(pkg, testName);
        const outputDir = getOutputDir(pkg, testName);

        createFolder(pkg, {
            name: testName,
            files: [
                {
                    name: 'testPng.png',
                    content: assetPath('image/sp-2.png'),
                },
                {
                    name: 'testJpg.jpg',
                    content: assetPath('image/sp-3.jpg'),
                },
            ],
            folders: [],
        });

        const pack = new AssetPack({
            entry: inputDir,
            cacheLocation: getCacheDir(pkg, testName),
            output: outputDir,
            cache: false,
            pipes: [
                compress({
                    png: true,
                    webp: true,
                    avif: true,
                    jpg: true,
                    astc: true,
                    basis: true,
                    etc: true,
                    bc7: false, // Disabled due to the absence of libomp on the GitHub Actions runner: "error while loading shared libraries: libomp.so.5"
                }),
            ],
        });

        await pack.run();

        expect(existsSync(`${outputDir}/testPng.png`)).toBe(true);
        expect(existsSync(`${outputDir}/testPng.webp`)).toBe(true);
        expect(existsSync(`${outputDir}/testPng.avif`)).toBe(true);
        expect(existsSync(`${outputDir}/testPng.astc.ktx`)).toBe(true);
        expect(existsSync(`${outputDir}/testPng.basis.ktx2`)).toBe(true);
        expect(existsSync(`${outputDir}/testPng.bc7.dds`)).toBe(false);
        expect(existsSync(`${outputDir}/testPng.etc.ktx`)).toBe(true);

        expect(existsSync(`${outputDir}/testJpg.jpg`)).toBe(true);
        expect(existsSync(`${outputDir}/testJpg.webp`)).toBe(true);
        expect(existsSync(`${outputDir}/testJpg.avif`)).toBe(true);
        expect(existsSync(`${outputDir}/testJpg.png`)).toBe(false);
        expect(existsSync(`${outputDir}/testJpg.astc.ktx`)).toBe(true);
        expect(existsSync(`${outputDir}/testJpg.basis.ktx2`)).toBe(true);
        expect(existsSync(`${outputDir}/testJpg.bc7.dds`)).toBe(false);
        expect(existsSync(`${outputDir}/testJpg.etc.ktx`)).toBe(true);
    });

    it('should compress png with 1 plugin', async () => {
        const testName = 'compress-png-1-plugin';
        const inputDir = getInputDir(pkg, testName);
        const outputDir = getOutputDir(pkg, testName);

        createFolder(pkg, {
            name: testName,
            files: [
                {
                    name: 'testPng.png',
                    content: assetPath('image/sp-2.png'),
                },
                {
                    name: 'testJpg.jpg',
                    content: assetPath('image/sp-3.jpg'),
                },
            ],
            folders: [],
        });
        const pack = new AssetPack({
            entry: inputDir,
            cacheLocation: getCacheDir(pkg, testName),
            output: outputDir,
            cache: false,
            pipes: [
                compress({
                    png: false,
                    webp: true,
                    jpg: false,
                    avif: true,
                    astc: true,
                    basis: true,
                    etc: true,
                    bc7: false,
                }),
            ],
            assetSettings: [
                {
                    files: ['**/*.png'],
                    settings: {
                        tags: {
                            nc: 'ncc',
                        },
                    },
                },
            ],
        });

        await pack.run();

        expect(existsSync(`${outputDir}/testPng.png`)).toBe(true);
        expect(existsSync(`${outputDir}/testPng.webp`)).toBe(true);
        expect(existsSync(`${outputDir}/testPng.avif`)).toBe(true);
        expect(existsSync(`${outputDir}/testPng.astc.ktx`)).toBe(true);
        expect(existsSync(`${outputDir}/testPng.basis.ktx2`)).toBe(true);
        expect(existsSync(`${outputDir}/testPng.bc7.dds`)).toBe(false);
        expect(existsSync(`${outputDir}/testPng.etc.ktx`)).toBe(true);

        expect(existsSync(`${outputDir}/testJpg.jpg`)).toBe(true);
        expect(existsSync(`${outputDir}/testJpg.webp`)).toBe(true);
        expect(existsSync(`${outputDir}/testJpg.avif`)).toBe(true);
        expect(existsSync(`${outputDir}/testJpg.astc.ktx`)).toBe(true);
        expect(existsSync(`${outputDir}/testJpg.basis.ktx2`)).toBe(true);
        expect(existsSync(`${outputDir}/testJpg.bc7.dds`)).toBe(false);
        expect(existsSync(`${outputDir}/testJpg.png`)).toBe(false);
        expect(existsSync(`${outputDir}/testJpg.etc.ktx`)).toBe(true);
    });

    it('should be able to turn off a compression', async () => {
        const testName = 'compress-off';
        const inputDir = getInputDir(pkg, testName);
        const outputDir = getOutputDir(pkg, testName);

        createFolder(pkg, {
            name: testName,
            files: [
                {
                    name: 'testPng.png',
                    content: assetPath('image/sp-2.png'),
                },
                {
                    name: 'testJpg.jpg',
                    content: assetPath('image/sp-3.jpg'),
                },
            ],
            folders: [],
        });
        const pack = new AssetPack({
            entry: inputDir,
            cacheLocation: getCacheDir(pkg, testName),
            output: outputDir,
            cache: false,
            pipes: [
                compress({
                    webp: false,
                    avif: false,
                }),
            ],
        });

        await pack.run();

        expect(existsSync(`${outputDir}/testPng.png`)).toBe(true);
        expect(existsSync(`${outputDir}/testPng.webp`)).toBe(false);
        expect(existsSync(`${outputDir}/testPng.avif`)).toBe(false);
        expect(existsSync(`${outputDir}/testPng.astc.ktx`)).toBe(false);
        expect(existsSync(`${outputDir}/testPng.bc7.dds`)).toBe(false);
        expect(existsSync(`${outputDir}/testPng.basis.ktx2`)).toBe(false);
        expect(existsSync(`${outputDir}/testPng.etc.ktx`)).toBe(false);

        expect(existsSync(`${outputDir}/testJpg.jpg`)).toBe(true);
        expect(existsSync(`${outputDir}/testJpg.webp`)).toBe(false);
        expect(existsSync(`${outputDir}/testJpg.avif`)).toBe(false);
        expect(existsSync(`${outputDir}/testJpg.png`)).toBe(false);
        expect(existsSync(`${outputDir}/testJpg.astc.ktx`)).toBe(false);
        expect(existsSync(`${outputDir}/testJpg.bc7.dds`)).toBe(false);
        expect(existsSync(`${outputDir}/testJpg.basis.ktx2`)).toBe(false);
        expect(existsSync(`${outputDir}/testJpg.etc.ktx`)).toBe(false);
    });

    it('should be able to omit a compression', async () => {
        const testName = 'compress-omit';
        const inputDir = getInputDir(pkg, testName);
        const outputDir = getOutputDir(pkg, testName);

        createFolder(pkg, {
            name: testName,
            files: [
                {
                    name: 'testPng.png',
                    content: assetPath('image/sp-2.png'),
                },
                {
                    name: 'testJpg.jpg',
                    content: assetPath('image/sp-3.jpg'),
                },
            ],
            folders: [],
        });
        const pack = new AssetPack({
            entry: inputDir,
            cacheLocation: getCacheDir(pkg, testName),
            output: outputDir,
            cache: false,
            pipes: [
                compress({
                    png: 'skip',
                    jpg: 'skip',
                    webp: true,
                }),
            ],
        });

        await pack.run();

        expect(existsSync(`${outputDir}/testPng.png`)).toBe(false);
        expect(existsSync(`${outputDir}/testPng.webp`)).toBe(true);
        expect(existsSync(`${outputDir}/testPng.avif`)).toBe(false);
        expect(existsSync(`${outputDir}/testPng.astc.ktx`)).toBe(false);
        expect(existsSync(`${outputDir}/testPng.bc7.dds`)).toBe(false);
        expect(existsSync(`${outputDir}/testPng.basis.ktx2`)).toBe(false);
        expect(existsSync(`${outputDir}/testPng.etc.ktx`)).toBe(false);

        expect(existsSync(`${outputDir}/testJpg.jpg`)).toBe(false);
        expect(existsSync(`${outputDir}/testJpg.webp`)).toBe(true);
        expect(existsSync(`${outputDir}/testJpg.avif`)).toBe(false);
        expect(existsSync(`${outputDir}/testJpg.png`)).toBe(false);
        expect(existsSync(`${outputDir}/testJpg.astc.ktx`)).toBe(false);
        expect(existsSync(`${outputDir}/testJpg.bc7.dds`)).toBe(false);
        expect(existsSync(`${outputDir}/testJpg.basis.ktx2`)).toBe(false);
        expect(existsSync(`${outputDir}/testJpg.etc.ktx`)).toBe(false);
    });

    it('should pass the basis options to basisu', async () => {
        // a KTX2 file holds its level count at byte 40, and its supercompression scheme at byte 44:
        // 0 for none, 1 for BasisLZ (ETC1S) and 2 for Zstandard
        const ktx2Header = async (testName: string, basis: CompressOptions['basis']) => {
            const inputDir = getInputDir(pkg, testName);
            const outputDir = getOutputDir(pkg, testName);

            createFolder(pkg, {
                name: testName,
                files: [{ name: 'testPng.png', content: assetPath('image/sp-2.png') }],
                folders: [],
            });

            await new AssetPack({
                entry: inputDir,
                cacheLocation: getCacheDir(pkg, testName),
                output: outputDir,
                cache: false,
                pipes: [compress({ webp: false, basis })],
            }).run();

            const ktx2 = readFileSync(`${outputDir}/testPng.basis.ktx2`);

            return { levels: ktx2.readUInt32LE(40), supercompression: ktx2.readUInt32LE(44) };
        };

        expect(await ktx2Header('compress-basis-default', true)).toEqual({ levels: 1, supercompression: 0 });
        expect(await ktx2Header('compress-basis-uastc', { level: 0, zstandard: true, mipmaps: true })).toEqual({
            levels: 9,
            supercompression: 2,
        });
        expect(await ktx2Header('compress-basis-etc1s', { type: 'ETC1S' })).toEqual({ levels: 1, supercompression: 1 });
    });
});
