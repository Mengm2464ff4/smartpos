import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import {
    Check,
    Ruler,
    X,
    CheckCircle2,
    AlertCircle
} from 'lucide-react';

const colorMap = {
    black: '#171717',
    white: '#ffffff',
    beige: '#d6c3ac',
    brown: '#795548',
    blue: '#2563eb',
    navy: '#172554',
    red: '#dc2626',
    pink: '#f9a8d4',
    gray: '#9ca3af',
    grey: '#9ca3af',
    green: '#15803d',
    cream: '#fffdd0',
    yellow: '#facc15',
    purple: '#9333ea',
    orange: '#f97316',
    olive: '#808000'
};

const sizeOrder = [
    'XXS', 'XS', 'S', 'M',
    'L', 'XL', 'XXL', 'XXXL'
];

const sizeLabels = {
    XXS: 'Double Extra Small',
    XS: 'Extra Small',
    S: 'Small',
    M: 'Medium',
    L: 'Large',
    XL: 'Extra Large',
    XXL: 'Double Extra Large',
    XXXL: 'Triple Extra Large'
};

function sortSizes(a, b) {
    const first = sizeOrder.indexOf(a);
    const second = sizeOrder.indexOf(b);

    if (first !== -1 && second !== -1) {
        return first - second;
    }

    if (first !== -1) return -1;
    if (second !== -1) return 1;

    return a.localeCompare(b, undefined, {
        numeric: true
    });
}

export default function ProductOptions({
    product,
    variants,
    onSelect
}) {
    const [showGuide, setShowGuide] = useState(false);

    const colors = [...new Set(
        variants.map(item => item.color).filter(Boolean)
    )];

    const sizes = [...new Set(
        variants.map(item => item.size).filter(Boolean)
    )].sort(sortSizes);


    function selectColor(color) {
        const matches = variants.filter(
            item => item.color === color
        );

        const next =
            matches.find(item =>
                item.size === product.size &&
                item.available
            ) ||
            matches.find(item => item.available) ||
            matches.find(item => item.size === product.size) ||
            matches[0];

        if (next) onSelect(next);
    }


    function selectSize(size) {
        const next = variants.find(
            item =>
                item.color === product.color &&
                item.size === size
        );

        if (next) onSelect(next);
    }


    return (
        <div className="space-y-8">

            {/* Color options */}
            {colors.length > 0 && (
                <div className="space-y-4">

                    <p className="text-sm font-semibold">
                        Color:
                        <span className="ml-2 font-normal text-neutral-500">
                            {product.color}
                        </span>
                    </p>

                    <div className="flex flex-wrap gap-4">

                        {colors.map(color => {
                            const selected =
                                product.color === color;

                            const available = variants.some(
                                item =>
                                    item.color === color &&
                                    item.available
                            );

                            const lightColor = [
                                'white', 'beige', 'cream',
                                'gray', 'grey', 'pink', 'yellow'
                            ].includes(color.toLowerCase());

                            return (
                                <motion.button
                                    key={color}
                                    type="button"
                                    whileHover={{ y: -3 }}
                                    whileTap={{ scale: 0.92 }}
                                    onClick={() => selectColor(color)}
                                    aria-label={
                                        `${color}${available ? '' : ' - sold out'}`
                                    }
                                    aria-pressed={selected}
                                    className="flex flex-col items-center gap-2"
                                >

                                    <span
                                        className={`rounded-full border-2 p-1 transition-colors ${
                                            selected
                                                ? 'border-black'
                                                : 'border-transparent'
                                        }`}
                                    >

                                        <span
                                            style={{
                                                backgroundColor:
                                                    colorMap[color.toLowerCase()] ||
                                                    '#d4d4d4'
                                            }}
                                            className={`grid h-10 w-10 place-items-center rounded-full border border-neutral-200 ${
                                                !available ? 'opacity-50' : ''
                                            }`}
                                        >
                                            {selected && (
                                                <Check
                                                    size={18}
                                                    className={
                                                        lightColor
                                                            ? 'text-black'
                                                            : 'text-white'
                                                    }
                                                />
                                            )}
                                        </span>

                                    </span>

                                    <span className={`text-xs ${
                                        selected
                                            ? 'font-medium text-black'
                                            : 'text-neutral-500'
                                    }`}>
                                        {color}
                                    </span>

                                </motion.button>
                            );
                        })}

                    </div>
                </div>
            )}


            {/* Size options */}
            {sizes.length > 0 && (
                <div className="space-y-4">

                    <div className="flex items-center justify-between gap-3">

                        <p className="text-sm font-semibold">
                            Select Size:
                            <span className="ml-2 font-normal text-neutral-500">
                                {product.size}
                            </span>
                        </p>

                        <button
                            type="button"
                            onClick={() => setShowGuide(true)}
                            className="flex items-center gap-2 text-xs text-neutral-500 underline underline-offset-4 hover:text-black"
                        >
                            <Ruler size={16} />
                            Size Guide
                        </button>

                    </div>

                    <div className="flex flex-wrap gap-3">

                        {sizes.map(size => {

                            const variant = variants.find(
                                item =>
                                    item.size === size &&
                                    item.color === product.color
                            );

                            const selected =
                                product.size === size;

                            return (
                                <motion.button
                                    key={size}
                                    type="button"
                                    whileTap={{ scale: 0.95 }}
                                    disabled={!variant}
                                    onClick={() => selectSize(size)}
                                    aria-pressed={selected}
                                    title={
                                        !variant
                                            ? 'Not offered in this color'
                                            : variant.available
                                                ? size
                                                : 'Sold out'
                                    }
                                    className={`relative h-12 min-w-12 overflow-hidden rounded-sm border px-4 text-sm transition-colors ${
                                        selected
                                            ? 'border-black bg-black text-white'
                                            : 'border-neutral-300 bg-white hover:border-black'
                                    } ${
                                        !variant?.available
                                            ? 'line-through opacity-50'
                                            : ''
                                    } disabled:cursor-not-allowed`}
                                >
                                    {size}
                                </motion.button>
                            );
                        })}

                    </div>

                    <p className="text-xs text-neutral-400">
                        Crossed-out sizes are sold out or unavailable.
                    </p>

                </div>
            )}


            {/* Availability indicator */}
            <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex items-center gap-2 rounded-lg px-4 py-3 text-sm ${
                    product.available
                        ? 'bg-green-50 text-green-700'
                        : 'bg-neutral-100 text-neutral-500'
                }`}
            >
                {product.available ? (
                    <>
                        <CheckCircle2 size={18} />
                        Available for purchase
                    </>
                ) : (
                    <>
                        <AlertCircle size={18} />
                        This option is currently sold out
                    </>
                )}
            </motion.div>


            {/* Size guide popup */}
            <AnimatePresence>

                {showGuide && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setShowGuide(false)}
                        onKeyDown={e => {
                            if (e.key === 'Escape') {
                                setShowGuide(false);
                            }
                        }}
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
                    >

                        <motion.div
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="size-guide-title"
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            onClick={e => e.stopPropagation()}
                            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl md:p-8"
                        >

                            <div className="mb-6 flex items-center justify-between">

                                <div>
                                    <p className="text-xs tracking-widest text-neutral-500">
                                        SMARTPOS FASHION
                                    </p>

                                    <h2
                                        id="size-guide-title"
                                        className="mt-2 text-2xl font-medium"
                                    >
                                        Size Guide
                                    </h2>
                                </div>

                                <button
                                    autoFocus
                                    type="button"
                                    aria-label="Close size guide"
                                    onClick={() => setShowGuide(false)}
                                    className="rounded-full p-2 hover:bg-neutral-100"
                                >
                                    <X size={24} />
                                </button>

                            </div>

                            <p className="mb-6 text-sm leading-relaxed text-neutral-500">
                                Find the available sizes for this product.
                            </p>

                            <table className="w-full text-left text-sm">

                                <thead className="bg-neutral-100">
                                    <tr>
                                        <th className="p-3">Size</th>
                                        <th className="p-3">Description</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {sizes.map(size => (
                                        <tr
                                            key={size}
                                            className="border-b border-neutral-200"
                                        >
                                            <td className="p-3 font-medium">
                                                {size}
                                            </td>

                                            <td className="p-3 text-neutral-500">
                                                {sizeLabels[size] || size}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>

                            </table>

                            <p className="mt-5 text-xs leading-relaxed text-neutral-500">
                                Actual measurements may vary depending
                                on the garment and brand.
                            </p>

                            <button
                                type="button"
                                onClick={() => setShowGuide(false)}
                                className="mt-6 w-full bg-black py-3 text-sm font-medium text-white"
                            >
                                Close
                            </button>

                        </motion.div>

                    </motion.div>
                )}

            </AnimatePresence>

        </div>
    );
}