import { useId, useState } from 'react';

import { MapPin } from 'lucide-react';

import {
    phnomPenhLocations
} from '../../../data/phnomPenhLocations';

const fieldClass = `
    w-full rounded-lg border border-neutral-300
    bg-white px-4 py-3 text-sm outline-none
    transition-colors focus:border-black
    disabled:opacity-50
`;

export default function LocationPicker({ onSelect }) {

    const id = useId();

    const [district, setDistrict] = useState('');
    const [sangkat, setSangkat] = useState('');
    const [details, setDetails] = useState('');

    const districts = Object.keys(phnomPenhLocations);

    const sangkats =
        phnomPenhLocations[district] || [];

    const completeAddress = [
        details.trim(),
        sangkat ? `Sangkat ${sangkat}` : '',
        district ? `Khan ${district}` : '',
        'Phnom Penh, Cambodia'
    ].filter(Boolean).join(', ');

    const canSelect = Boolean(
        district &&
        sangkat &&
        details.trim() &&
        completeAddress.length <= 500
    );

    function handleDistrictChange(event) {
        setDistrict(event.target.value);
        setSangkat('');
    }

    function handleSelect() {

        if (!canSelect) return;

        onSelect(completeAddress);
    }

    return (

        <section className="space-y-5 rounded-xl border border-neutral-200 bg-neutral-50 p-5">

            <div className="flex items-center gap-2">

                <MapPin size={20} />

                <h3 className="font-semibold">
                    Select Location
                </h3>

            </div>

            {/* City */}
            <div className="space-y-2">

                <label
                    htmlFor={`${id}-city`}
                    className="text-sm font-medium"
                >
                    Province / City
                </label>

                <input
                    id={`${id}-city`}
                    value="Phnom Penh"
                    readOnly
                    className={fieldClass}
                />

            </div>

            {/* District and Sangkat */}
            <div className="grid gap-4 sm:grid-cols-2">

                <div className="space-y-2">

                    <label
                        htmlFor={`${id}-district`}
                        className="text-sm font-medium"
                    >
                        Khan (District)
                    </label>

                    <select
                        id={`${id}-district`}
                        value={district}
                        onChange={handleDistrictChange}
                        className={fieldClass}
                    >

                        <option value="">
                            Select Khan
                        </option>

                        {districts.map(item => (

                            <option key={item} value={item}>
                                {item}
                            </option>

                        ))}

                    </select>

                </div>

                <div className="space-y-2">

                    <label
                        htmlFor={`${id}-sangkat`}
                        className="text-sm font-medium"
                    >
                        Sangkat
                    </label>

                    <select
                        id={`${id}-sangkat`}
                        value={sangkat}
                        disabled={!district}
                        onChange={event =>
                            setSangkat(event.target.value)
                        }
                        className={fieldClass}
                    >

                        <option value="">
                            Select Sangkat
                        </option>

                        {sangkats.map(item => (

                            <option key={item} value={item}>
                                {item}
                            </option>

                        ))}

                    </select>

                </div>

            </div>

            {/* Street and building information */}
            <div className="space-y-2">

                <label
                    htmlFor={`${id}-details`}
                    className="text-sm font-medium"
                >
                    Street, House No. & Landmark
                </label>

                <textarea
                    id={`${id}-details`}
                    value={details}
                    onChange={event =>
                        setDetails(event.target.value)
                    }
                    placeholder="House 25, Street 271, near..."
                    rows={3}
                    maxLength={360}
                    className={fieldClass}
                />

            </div>

            {/* Address preview */}
            {district && sangkat && (

                <div className="rounded-lg border border-neutral-200 bg-white p-4">

                    <p className="mb-2 text-xs text-neutral-500">
                        Address preview
                    </p>

                    <p className="break-words text-sm leading-relaxed">
                        {completeAddress}
                    </p>

                </div>

            )}

            <button
                type="button"
                disabled={!canSelect}
                onClick={handleSelect}
                className="w-full rounded-lg bg-black px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
                Use This Address
            </button>

        </section>

    );
}