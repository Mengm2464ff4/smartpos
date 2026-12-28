import React from 'react';

import {
    describe,
    it,
    expect,
    vi,
    beforeEach,
    afterEach
} from 'vitest';

import {
    render,
    screen,
    cleanup,
    fireEvent
} from '@testing-library/react';

import KHQRPaymentPanel from './KHQRPaymentPanel';

import {
    getOrderPayment,
    initiateOrderPayment,
    verifyOrderPayment
} from '../../../services/shopService';


// Mock all payment API requests
vi.mock('../../../services/shopService', () => ({

    getOrderPayment: vi.fn(),

    initiateOrderPayment: vi.fn(),

    verifyOrderPayment: vi.fn()

}));


// Mock API error formatting
vi.mock('../../../services/api', () => ({

    errorText: error => error.message

}));


const order = {

    id: 101,

    payment_method: 'KHQR',

    status: 'PENDING'

};


function createPayment(overrides = {}) {

    return {

        order_id: 101,

        order_status: 'PENDING',

        payment_method: 'KHQR',

        status: 'CREATED',

        amount: '10.79',

        currency: 'USD',

        checkout_enabled: false,

        can_initiate: false,

        can_verify: false,

        checkout_url: null,

        expires_at: null,

        verified_at: null,

        ...overrides

    };

}


function pendingPayment(overrides = {}) {

    return createPayment({

        status: 'PENDING',

        checkout_enabled: true,

        can_verify: true,

        checkout_url:
            'https://qrapi.payway.com.kh/offline-test-only',

        expires_at: new Date(
            Date.now() + 600000
        ).toISOString(),

        ...overrides

    });

}


describe('KHQR Payment Panel', () => {

    beforeEach(() => {

        vi.resetAllMocks();

    });


    afterEach(() => {

        cleanup();

    });


    it('blocks disabled KHQR payments', async () => {

        getOrderPayment.mockResolvedValue(
            createPayment({
                can_initiate: true,
                can_verify: true
            })
        );

        render(
            <KHQRPaymentPanel order={order} />
        );

        expect(
            await screen.findByText(
                'Payment currently unavailable'
            )
        ).toBeTruthy();

        expect(
            screen.queryByRole('button', {
                name: 'Generate KHQR Payment'
            })
        ).toBeNull();

        expect(
            screen.queryByRole('button', {
                name: 'Check Payment Status'
            })
        ).toBeNull();

        expect(initiateOrderPayment).not.toHaveBeenCalled();

        expect(verifyOrderPayment).not.toHaveBeenCalled();

    });


    it('shows pending payment and countdown', async () => {

        getOrderPayment.mockResolvedValue(
            pendingPayment()
        );

        render(
            <KHQRPaymentPanel order={order} />
        );

        expect(
            await screen.findByText('Payment pending')
        ).toBeTruthy();

        expect(
            screen.getByText(/Time remaining:/)
        ).toBeTruthy();

        expect(
            screen.getByRole('link', {
                name: /Open PayWay Checkout/
            }).getAttribute('href')
        ).toBe(
            'https://qrapi.payway.com.kh/offline-test-only'
        );

    });


    it('hides expired checkout URL', async () => {

        getOrderPayment.mockResolvedValue(
            pendingPayment({

                expires_at: new Date(
                    Date.now() - 60000
                ).toISOString()

            })
        );

        render(
            <KHQRPaymentPanel order={order} />
        );

        expect(
            await screen.findByText(
                'QR time expired. Check payment status.'
            )
        ).toBeTruthy();

        expect(
            screen.queryByRole('link', {
                name: /Open PayWay Checkout/
            })
        ).toBeNull();

        expect(
            screen.getByRole('button', {
                name: 'Check Payment Status'
            })
        ).toBeTruthy();

    });


    it('shows verified payment success', async () => {

        getOrderPayment.mockResolvedValue(
            createPayment({

                status: 'PAID',

                checkout_enabled: true,

                verified_at: new Date().toISOString()

            })
        );

        render(
            <KHQRPaymentPanel order={order} />
        );

        expect(
            await screen.findByText(
                'Payment Successful'
            )
        ).toBeTruthy();

        expect(
            screen.queryByRole('link', {
                name: /Open PayWay Checkout/
            })
        ).toBeNull();

    });


    it('blocks untrusted checkout URLs', async () => {

        getOrderPayment.mockResolvedValue(
            pendingPayment({

                checkout_url:
                    'https://qrapi.payway.com.kh.example.invalid/qr'

            })
        );

        render(
            <KHQRPaymentPanel order={order} />
        );

        await screen.findByText('Payment pending');

        expect(
            screen.queryByRole('link', {
                name: /Open PayWay Checkout/
            })
        ).toBeNull();

    });


    it('initiates payment and reloads server status', async () => {

        getOrderPayment
            .mockResolvedValueOnce(
                createPayment({

                    checkout_enabled: true,

                    can_initiate: true

                })
            )
            .mockResolvedValue(
                pendingPayment()
            );

        initiateOrderPayment.mockResolvedValue({});

        render(
            <KHQRPaymentPanel order={order} />
        );

        const button = await screen.findByRole(
            'button',
            {
                name: 'Generate KHQR Payment'
            }
        );

        fireEvent.click(button);

        expect(
            await screen.findByRole('link', {
                name: /Open PayWay Checkout/
            })
        ).toBeTruthy();

        expect(
            initiateOrderPayment
        ).toHaveBeenCalledWith(order.id);

        expect(
            initiateOrderPayment
        ).toHaveBeenCalledTimes(1);

    });


    it('verifies payment using the backend', async () => {

        getOrderPayment
            .mockResolvedValueOnce(
                pendingPayment()
            )
            .mockResolvedValue(
                createPayment({

                    status: 'PAID',

                    checkout_enabled: true,

                    verified_at: new Date().toISOString()

                })
            );

        verifyOrderPayment.mockResolvedValue({});

        render(
            <KHQRPaymentPanel order={order} />
        );

        const button = await screen.findByRole(
            'button',
            {
                name: 'Check Payment Status'
            }
        );

        fireEvent.click(button);

        expect(
            await screen.findByText(
                'Payment Successful'
            )
        ).toBeTruthy();

        expect(
            verifyOrderPayment
        ).toHaveBeenCalledWith(order.id);

    });


    it('does not mark unverified payment as paid', async () => {

        getOrderPayment.mockResolvedValue(
            pendingPayment()
        );

        verifyOrderPayment.mockRejectedValue(

            new Error(
                'Payment not yet confirmed.'
            )

        );

        render(
            <KHQRPaymentPanel order={order} />
        );

        const button = await screen.findByRole(
            'button',
            {
                name: 'Check Payment Status'
            }
        );

        fireEvent.click(button);

        expect(
            await screen.findByText(
                'Payment not yet confirmed.'
            )
        ).toBeTruthy();

        expect(
            screen.queryByText(
                'Payment Successful'
            )
        ).toBeNull();

        expect(
            screen.getByText('Payment pending')
        ).toBeTruthy();

    });

});