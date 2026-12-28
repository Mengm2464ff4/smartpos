import { useState } from 'react';

import { motion } from 'framer-motion';

import LocationPicker from './LocationPicker';

import {
    X,
    Save,
    LoaderCircle
} from 'lucide-react';


const fieldClass = `
    w-full rounded-md border border-neutral-300
    bg-white px-4 py-3 text-sm outline-none
    focus:border-black
`;


export default function AddressForm({
    address,
    accountName,
    busy,
    onSave,
    onCancel
}) {

    const [values, setValues] = useState({

        label: address?.label || 'HOME',

        name: address?.name ?? accountName ?? '',

        phone: address?.phone || '',

        address: address?.address || ''

    });


    function updateField(name, value) {

        setValues(previous => ({
            ...previous,
            [name]: value
        }));

    }


    function handleSubmit(event) {

        event.preventDefault();

        if (busy) return;

        onSave({

            label: values.label,

            name: values.name.trim(),

            phone: values.phone.trim(),

            address: values.address.trim()

        });

    }


    return (

        <motion.form
            initial={{ opacity: 0, y: 15 }}

            animate={{ opacity: 1, y: 0 }}

            onSubmit={handleSubmit}

            className="space-y-5 rounded-xl border bg-white p-6"
        >

            <div className="flex items-center justify-between">

                <h2 className="text-xl font-semibold">

                    {address?.id
                        ? 'Edit Address'
                        : 'Add New Address'}

                </h2>

                <button
                    type="button"

                    onClick={onCancel}

                    disabled={busy}

                    aria-label="Close form"
                >

                    <X size={22} />

                </button>

            </div>


            {/* Address label */}

            <div className="space-y-2">

                <label htmlFor="address-label">
                    Address Type
                </label>

                <select
                    id="address-label"

                    value={values.label}

                    onChange={event =>
                        updateField('label', event.target.value)
                    }

                    className={fieldClass}
                >

                    <option value="HOME">Home</option>

                    <option value="OFFICE">Office</option>

                    <option value="OTHER">Other</option>

                </select>

            </div>


            {/* Full name */}

            <div className="space-y-2">

                <label htmlFor="address-name">
                    Full Name
                </label>

                <input
                    id="address-name"

                    value={values.name}

                    onChange={event =>
                        updateField('name', event.target.value)
                    }

                    maxLength={160}

                    autoComplete="name"

                    placeholder="Enter recipient name"

                    required

                    className={fieldClass}
                />

            </div>


            {/* Phone number */}

            <div className="space-y-2">

                <label htmlFor="address-phone">
                    Phone Number
                </label>

                <input
                    id="address-phone"

                    type="tel"

                    value={values.phone}

                    onChange={event =>
                        updateField('phone', event.target.value)
                    }

                    maxLength={30}

                    autoComplete="tel"

                    placeholder="Enter phone number"

                    required

                    className={fieldClass}
                />

            </div>


            {/* Delivery address */}

<div className="space-y-4">

    <h3 className="text-base font-semibold">
        Delivery Location
    </h3>

    {/* Province, Khan and Sangkat selector */}

    <fieldset disabled={busy}>

        <LocationPicker
            onSelect={fullAddress =>
                updateField('address', fullAddress)
            }
        />

    </fieldset>

    {/* Complete delivery address */}

    <div className="space-y-2">

        <label
            htmlFor="address-text"
            className="text-sm font-medium"
        >
            Complete Delivery Address
        </label>

        <textarea
            id="address-text"

            value={values.address}

            onChange={event =>
                updateField('address', event.target.value)
            }

            maxLength={500}

            autoComplete="street-address"

            placeholder="Select your location or enter your complete address"

            rows={4}

            required

            disabled={busy}

            className={fieldClass}
        />

        <p className="text-xs leading-relaxed text-neutral-500">
            You can edit your delivery address or add
            more details to help us find your location.
        </p>

    </div>

</div>


            {/* Form actions */}

            <div className="flex gap-3">

                <button
                    type="button"

                    onClick={onCancel}

                    disabled={busy}

                    className="flex-1 rounded-md border px-5 py-3"
                >

                    Cancel

                </button>


                <button
                    type="submit"

                    disabled={busy}

                    className="flex flex-1 items-center justify-center gap-2 rounded-md bg-black px-5 py-3 text-white disabled:opacity-50"
                >

                    {busy ? (

                        <LoaderCircle
                            size={18}
                            className="animate-spin"
                        />

                    ) : (

                        <Save size={18} />

                    )}

                    Save Address

                </button>

            </div>

        </motion.form>

    );

}