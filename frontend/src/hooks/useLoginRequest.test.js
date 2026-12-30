// @vitest-environment jsdom

import {
    describe,
    it,
    expect,
    vi,
    beforeEach,
    afterEach
} from 'vitest';

import {
    renderHook,
    act,
    cleanup
} from '@testing-library/react';

import useLoginRequest from './useLoginRequest';

import { waitForBackend } from '../services/backendService';


vi.mock('../services/backendService', () => ({

    waitForBackend: vi.fn()

}));


// Create a controllable asynchronous request
function deferred() {

    let resolve;

    const promise = new Promise(done => {

        resolve = done;

    });


    return {
        promise,
        resolve
    };

}


describe('Login request workflow', () => {

    beforeEach(() => {

        vi.resetAllMocks();

    });


    afterEach(() => {

        cleanup();

    });


    it('waits for backend readiness and blocks duplicate submissions', async () => {

        const readiness = deferred();

        const authentication = deferred();


        waitForBackend.mockReturnValue(
            readiness.promise
        );


        const action = vi.fn(
            () => authentication.promise
        );

        const onError = vi.fn();


        const { result } = renderHook(
            () => useLoginRequest()
        );


        let request;


        act(() => {

            request = result.current.run(
                action,
                onError
            );

            result.current.run(
                action,
                onError
            );

        });


        expect(result.current.connecting).toBe(true);

        expect(action).not.toHaveBeenCalled();

        expect(waitForBackend).toHaveBeenCalledTimes(1);


        await act(async () => {

            readiness.resolve(true);

        });


        expect(action).toHaveBeenCalledTimes(1);

        expect(result.current.connecting).toBe(false);

        expect(result.current.busy).toBe(true);


        await act(async () => {

            authentication.resolve();

            await request;

        });


        expect(result.current.busy).toBe(false);

        expect(onError).not.toHaveBeenCalled();

    });


    it('does not submit credentials when readiness fails', async () => {

        const error = new Error(
            'Server unavailable'
        );


        waitForBackend.mockRejectedValue(error);


        const action = vi.fn();

        const onError = vi.fn();


        const { result } = renderHook(
            () => useLoginRequest()
        );


        await act(async () => {

            await result.current.run(
                action,
                onError
            );

        });


        expect(action).not.toHaveBeenCalled();

        expect(onError).toHaveBeenCalledWith(error);

        expect(result.current.busy).toBe(false);

    });


    it('does not retry invalid credentials', async () => {

        waitForBackend.mockResolvedValue(true);


        const error = {

            response: {
                status: 401
            }

        };


        const action = vi.fn()
            .mockRejectedValue(error);

        const onError = vi.fn();


        const { result } = renderHook(
            () => useLoginRequest()
        );


        await act(async () => {

            await result.current.run(
                action,
                onError
            );

        });


        expect(action).toHaveBeenCalledTimes(1);

        expect(onError).toHaveBeenCalledWith(error);

    });


    it('shows a friendly authentication timeout message', async () => {

        waitForBackend.mockResolvedValue(true);


        const error = Object.assign(

            new Error('Request timed out'),

            { code: 'ECONNABORTED' }

        );


        const action = vi.fn()
            .mockRejectedValue(error);

        const onError = vi.fn();


        const { result } = renderHook(
            () => useLoginRequest()
        );


        await act(async () => {

            await result.current.run(
                action,
                onError
            );

        });


        expect(action).toHaveBeenCalledTimes(1);

        expect(onError).toHaveBeenCalledWith(

            expect.objectContaining({

                message: expect.stringContaining(
                    'Please try again'
                )

            })

        );

    });


    it('cancels readiness checking when leaving the page', async () => {

        const readiness = deferred();


        waitForBackend.mockReturnValue(
            readiness.promise
        );


        const action = vi.fn();

        const onError = vi.fn();


        const { result, unmount } = renderHook(
            () => useLoginRequest()
        );


        let request;


        act(() => {

            request = result.current.run(
                action,
                onError
            );

        });


        const signal =
            waitForBackend.mock.calls[0][0];


        unmount();


        expect(signal.aborted).toBe(true);


        readiness.resolve(true);

        await request;


        expect(action).not.toHaveBeenCalled();

    });

});