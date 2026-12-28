import {
    House,
    Building2,
    MapPin,
    Phone,
    Pencil,
    Trash2,
    CheckCircle2
} from 'lucide-react';

import { motion } from 'framer-motion';


export default function AddressCard({
    address,
    busy,
    onEdit,
    onDelete,
    onDefault
}) {

    const Icon = address.label === 'HOME'

        ? House

        : address.label === 'OFFICE'
            ? Building2
            : MapPin;


    return (

        <motion.article
            layout

            initial={{ opacity: 0, y: 15 }}

            animate={{ opacity: 1, y: 0 }}

            className="space-y-5 rounded-xl border border-neutral-200 bg-white p-6"
        >

            {/* Address header */}

            <div className="flex items-center justify-between gap-3">

                <div className="flex items-center gap-3">

                    <div className="grid h-12 w-12 place-items-center rounded-full bg-neutral-100">

                        <Icon size={22} />

                    </div>

                    <h3 className="font-semibold">

                        {address.label_display}

                    </h3>

                </div>


                {address.is_default && (

                    <span className="flex items-center gap-1 rounded-full bg-green-50 px-3 py-1.5 text-xs text-green-700">

                        <CheckCircle2 size={14} />

                        Default

                    </span>

                )}

            </div>


            {/* Contact information */}

            <div className="space-y-3">

                <p className="font-medium">

                    {address.name}

                </p>

                <div className="flex items-center gap-2 text-sm text-neutral-500">

                    <Phone size={16} />

                    {address.phone}

                </div>

                <div className="flex items-start gap-2 text-sm text-neutral-500">

                    <MapPin
                        size={18}
                        className="shrink-0"
                    />

                    <p className="whitespace-pre-wrap break-words">

                        {address.address}

                    </p>

                </div>

            </div>


            {/* Address actions */}

            <div className="flex items-center justify-between border-t pt-4">

                <button
                    type="button"

                    disabled={busy}

                    onClick={() => onEdit(address)}

                    className="flex items-center gap-2 text-sm hover:underline"
                >

                    <Pencil size={16} />

                    Edit

                </button>


                <button
                    type="button"

                    disabled={busy}

                    onClick={() => onDelete(address)}

                    className="flex items-center gap-2 text-sm text-red-600 hover:underline"
                >

                    <Trash2 size={16} />

                    Delete

                </button>

            </div>


            {!address.is_default && (

                <button
                    type="button"

                    disabled={busy}

                    onClick={() => onDefault(address.id)}

                    className="w-full rounded-md border border-black py-3 text-sm transition-colors hover:bg-black hover:text-white disabled:opacity-50"
                >

                    Set as Default

                </button>

            )}

        </motion.article>

    );

}