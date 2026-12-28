import { useEffect, useState } from 'react';

import { Link } from 'react-router-dom';

import { MapPin } from 'lucide-react';

import { useShop } from '../../../store/shopStore';

import { getSavedAddresses } from '../../../services/addressService';

import { errorText } from '../../../services/api';


export default function AddressSelector({ onSelect }) {

    const token = useShop(state => state.token);

    const [result, setResult] = useState(null);

    const [selectedId, setSelectedId] = useState('');


    useEffect(() => {

        setResult(null);

        setSelectedId('');

        if (!token) return;

        const controller = new AbortController();

        getSavedAddresses(token, controller.signal)

            .then(data => {

                if (!controller.signal.aborted) {

                    setResult({
                        token,
                        data
                    });

                }

            })

            .catch(error => {

                if (!controller.signal.aborted) {

                    setResult({
                        token,
                        error: errorText(error)
                    });

                }

            });

        return () => controller.abort();

    }, [token]);


    if (!token) return null;


    if (!result || result.token !== token) {

        return (

            <p className="text-sm text-neutral-500">

                Loading saved addresses...

            </p>

        );

    }


    if (result.error) {

        return (

            <p className="text-sm text-neutral-500">

                Saved addresses are unavailable.
                Please enter your delivery information manually.

            </p>

        );

    }


    const addresses = result.data;


    function selectAddress(id) {

        setSelectedId(id);

        const address = addresses.find(
            item => String(item.id) === id
        );

        if (address) {
            onSelect(address);
        }

    }


    return (

        <section className="space-y-4 rounded-lg border bg-neutral-50 p-5">

            <div className="flex items-center justify-between">

                <div className="flex items-center gap-2">

                    <MapPin size={20} />

                    <h3 className="font-medium">

                        Saved Addresses

                    </h3>

                </div>

                <Link
                    to="/shop/addresses"

                    className="text-xs underline"
                >

                    Manage

                </Link>

            </div>


            {addresses.length > 0 ? (

                <select
                    value={selectedId}

                    onChange={event =>
                        selectAddress(event.target.value)
                    }

                    className="w-full rounded-md border bg-white p-3 text-sm"
                >

                    <option value="">

                        Choose a saved address

                    </option>

                    {addresses.map(address => (

                        <option
                            key={address.id}

                            value={address.id}
                        >

                            {address.label_display}
                            {' — '}
                            {address.address}
                            {address.is_default
                                ? ' (Default)'
                                : ''}

                        </option>

                    ))}

                </select>

            ) : (

                <p className="text-sm text-neutral-500">

                    You haven't saved any addresses yet.

                </p>

            )}

        </section>

    );

}