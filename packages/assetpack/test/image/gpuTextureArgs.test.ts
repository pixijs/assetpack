import { describe, expect, it } from 'vitest';
import { basisArgs, bc7Args } from '../../src/image/utils/gpuTextureArgs.js';

describe('GPU texture flags', () => {
    it('should keep the encoder defaults when no option is set', () => {
        expect(basisArgs({})).toBeUndefined();
        expect(bc7Args({})).toBeUndefined();
    });

    it('should pass options set alone as they are, without the defaults', () => {
        expect(basisArgs({ options: ['-uastc_level', '2'] })).toEqual(['-uastc_level', '2']);
        expect(bc7Args({ options: ['-u4'] })).toEqual(['-u4']);
    });

    it('should not hand the encoder the options array itself', () => {
        const options = ['-mipmap'];

        expect(basisArgs({ options })).not.toBe(options);
    });

    it('should set UASTC flags over the defaults, then add options', () => {
        expect(basisArgs({ type: 'UASTC' })).toEqual([
            '-uastc_level',
            '4',
            '-uastc_rdo_l',
            '0.75',
            '-ktx2_no_zstandard',
        ]);
        expect(basisArgs({ level: 1, rdo: false, zstandard: true, mipmaps: true, options: ['-y_flip'] })).toEqual([
            '-uastc_level',
            '1',
            '-mipmap',
            '-y_flip',
        ]);
        expect(basisArgs({ zstandard: 18, linear: true })).toEqual([
            '-uastc_level',
            '4',
            '-uastc_rdo_l',
            '0.75',
            '-ktx2_zstandard_level',
            '18',
            '-linear',
        ]);
    });

    it('should set only the ETC1S flags asked for', () => {
        expect(basisArgs({ type: 'ETC1S' })).toEqual([]);
        expect(basisArgs({ type: 'ETC1S', quality: 200, compressionLevel: 3, mipmaps: true })).toEqual([
            '-q',
            '200',
            '-comp_level',
            '3',
            '-mipmap',
        ]);
    });

    it('should set BC7 flags over the defaults, then add options', () => {
        expect(bc7Args({ rdo: 0.1 })).toEqual(['-hr32', '-o', '-q', '-z0.1', '-zc8192']);
        expect(bc7Args({ quality: 4, rdo: false, perceptual: true, options: ['-y'] })).toEqual([
            '-hr32',
            '-o',
            '-q',
            '-u4',
            '-s',
            '-y',
        ]);
    });
});
