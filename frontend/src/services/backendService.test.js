import axios from 'axios';

import {
    describe,
    it,
    expect,
    vi,
    beforeEach
} from 'vitest';

import { publicApi } from './api';

import { waitForBackend } from './backendService';


vi.mock('./api', () => ({

    publicApi: {
        get: vi.fn()
    }

}));


describe('Backend readiness service', () => {

    beforeEach(() => {

        vi.resetAllMocks();

    });


    it('accepts a healthy backend', async () => {

        publicApi.get.mockResolvedValue({

            data: {
                status: 'success',
                database: 'connected'
            }

        });


        await expect(waitForBackend())
            .resolves.toBe(true);

    });


    it('rejects an unavailable database', async () => {

        publicApi.get.mockResolvedValue({

            data: {
                status: 'success',
                database: 'disconnected'
            }

        });


        await expect(waitForBackend())
            .rejects.toThrow('temporarily unavailable');

    });


    it('rejects an unexpected HTML response', async () => {

        publicApi.get.mockResolvedValue({

            data: '<html>Starting server...</html>'

        });


        await expect(waitForBackend())
            .rejects.toThrow('temporarily unavailable');

    });


    it('handles backend connection failures', async () => {

        publicApi.get.mockRejectedValue(

            new Error('Network Error')

        );


        await expect(waitForBackend())
            .rejects.toThrow('temporarily unavailable');

    });


    it('preserves request cancellation', async () => {

        const controller = new AbortController();

        const error = new axios.CanceledError();


        publicApi.get.mockRejectedValue(error);


        await expect(
            waitForBackend(controller.signal)
        ).rejects.toBe(error);

    });

});