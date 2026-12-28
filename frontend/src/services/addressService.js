import { publicApi } from './api';


const ADDRESS_URL = 'shop/addresses/';


async function addressRequest(token, options) {

    const { data } = await publicApi.request({

        ...options,

        headers: {
            Authorization: `Shop ${token}`
        }

    });

    return data;

}


// Get saved addresses
export function getSavedAddresses(token, signal) {

    return addressRequest(token, {

        method: 'GET',

        url: ADDRESS_URL,

        signal

    });

}


// Create address
export function createSavedAddress(token, values) {

    return addressRequest(token, {

        method: 'POST',

        url: ADDRESS_URL,

        data: values

    });

}


// Update address
export function updateSavedAddress(token, id, values) {

    return addressRequest(token, {

        method: 'PATCH',

        url: `${ADDRESS_URL}${id}/`,

        data: values

    });

}


// Delete address
export function deleteSavedAddress(token, id) {

    return addressRequest(token, {

        method: 'DELETE',

        url: `${ADDRESS_URL}${id}/`

    });

}


// Set default address
export function setDefaultAddress(token, id) {

    return addressRequest(token, {

        method: 'POST',

        url: `${ADDRESS_URL}${id}/default/`

    });

}