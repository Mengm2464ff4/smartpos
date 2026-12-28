import { useEffect, useState } from 'react';

import {
    Link,
    Navigate
} from 'react-router-dom';

import {
    Plus,
    MapPin,
    ArrowLeft,
    LoaderCircle
} from 'lucide-react';

import {
    motion,
    AnimatePresence
} from 'framer-motion';

import toast from 'react-hot-toast';

import { useShop } from '../../store/shopStore';

import { errorText } from '../../services/api';

import {
    getSavedAddresses,
    createSavedAddress,
    updateSavedAddress,
    deleteSavedAddress,
    setDefaultAddress
} from '../../services/addressService';

import AddressCard from '../../components/shop/addresses/AddressCard';

import AddressForm from '../../components/shop/addresses/AddressForm';


export default function Addresses() {

    const { account, token } = useShop();

    if (!token) {
        return <Navigate to="/shop/login" replace />;
    }

    return (

        <AddressBook
            key={account?.id || 'customer'}
            token={token}
            accountName={account?.name}
        />

    );

}


function AddressBook({ token, accountName }) {

    const [result, setResult] = useState(null);

    const [editor, setEditor] = useState(null);

    const [busy, setBusy] = useState(false);

    const [revision, setRevision] = useState(0);


    // Load saved addresses

    useEffect(() => {

        const controller = new AbortController();

        setResult(null);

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

    }, [token, revision]);


    const loading =
        !result || result.token !== token;

    const addresses = loading
        ? []
        : result.data || [];

    const error = loading
        ? ''
        : result.error;


    // Refresh database records

    function refresh() {

        setResult(null);

        setRevision(value => value + 1);

    }


    // Handle API actions

    async function runAction(action, message, closeEditor = false) {

        if (busy) return;

        setBusy(true);

        try {

            await action();

            if (useShop.getState().token !== token) return;

            if (closeEditor) {
                setEditor(null);
            }

            toast.success(message);

            refresh();

        } catch (error) {

            toast.error(errorText(error));

        } finally {

            setBusy(false);

        }

    }


    // Create or update address

    function handleSave(values) {

        if (editor?.id) {

            return runAction(

                () => updateSavedAddress(
                    token,
                    editor.id,
                    values
                ),

                'Address updated successfully',

                true

            );

        }

        return runAction(

            () => createSavedAddress(token, values),

            'Address saved successfully',

            true

        );

    }


    // Delete address

    function handleDelete(address) {

        if (!window.confirm(
            `Delete your ${address.label_display} address?`
        )) return;


        return runAction(

            () => deleteSavedAddress(token, address.id),

            'Address deleted'

        );

    }


    // Set default

    function handleDefault(id) {

        return runAction(

            () => setDefaultAddress(token, id),

            'Default address updated'

        );

    }


    return (

        <motion.section
            initial={{ opacity: 0 }}

            animate={{ opacity: 1 }}

            className="mx-auto min-h-[65vh] max-w-6xl space-y-8 px-4 py-12"
        >

            <Link
                to="/shop/profile"

                className="inline-flex items-center gap-2 text-sm text-neutral-500 hover:text-black"
            >

                <ArrowLeft size={18} />

                Back to My Account

            </Link>


            {/* Page header */}

            <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-6">

                <div className="space-y-3">

                    <h1 className="text-3xl font-medium md:text-5xl">

                        My Addresses

                    </h1>

                    <p className="text-neutral-500">

                        Manage your saved delivery addresses.

                    </p>

                </div>


                <button
                    type="button"

                    disabled={busy || loading}

                    onClick={() => setEditor({})}

                    className="flex items-center gap-2 bg-black px-5 py-3 text-sm text-white disabled:opacity-50"
                >

                    <Plus size={19} />

                    Add Address

                </button>

            </div>


            {/* Address form */}

            <AnimatePresence>

                {editor && (

                    <AddressForm
                        key={editor.id || 'new'}

                        address={editor}

                        accountName={accountName}

                        busy={busy}

                        onSave={handleSave}

                        onCancel={() => setEditor(null)}
                    />

                )}

            </AnimatePresence>


            {/* Address list */}

            {loading ? (

                <div className="flex items-center justify-center gap-3 py-20">

                    <LoaderCircle
                        size={25}
                        className="animate-spin"
                    />

                    Loading addresses...

                </div>

            ) : error ? (

                <div className="space-y-4 py-16 text-center">

                    <p role="alert" className="text-red-600">

                        {error}

                    </p>

                    <button
                        type="button"

                        onClick={refresh}

                        className="underline"
                    >

                        Try Again

                    </button>

                </div>

            ) : addresses.length === 0 ? (

                <div className="space-y-5 py-20 text-center">

                    <MapPin
                        size={48}
                        className="mx-auto text-neutral-400"
                    />

                    <h2 className="text-xl font-semibold">

                        No saved addresses

                    </h2>

                    <p className="text-neutral-500">

                        Add an address to make checkout easier.

                    </p>

                </div>

            ) : (

                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">

                    {addresses.map(address => (

                        <AddressCard
                            key={address.id}

                            address={address}

                            busy={busy}

                            onEdit={setEditor}

                            onDelete={handleDelete}

                            onDefault={handleDefault}
                        />

                    ))}

                </div>

            )}

        </motion.section>

    );

}