import {
    UserRound,
    Phone,
    MapPin,
    Truck,
    Store
} from 'lucide-react';


export default function DeliveryDetails({ order }) {

    const isDelivery = order.fulfillment === 'DELIVERY';


    return (

        <section className="space-y-5 rounded-xl border border-neutral-200 bg-white p-6">

            <h2 className="text-xl font-semibold">

                Delivery Information

            </h2>


            <div className="flex items-center gap-3">

                {isDelivery
                    ? <Truck size={23} />
                    : <Store size={23} />}

                <div>

                    <p className="text-sm font-medium">

                        {isDelivery
                            ? 'Home Delivery'
                            : 'Store Pickup'}

                    </p>

                </div>

            </div>


            <div className="flex items-center gap-3">

                <UserRound
                    size={20}
                    className="text-neutral-500"
                />

                <span className="text-sm">

                    {order.name}

                </span>

            </div>


            <div className="flex items-center gap-3">

                <Phone
                    size={20}
                    className="text-neutral-500"
                />

                <span className="text-sm">

                    {order.phone}

                </span>

            </div>


            {order.address && (

                <div className="flex items-start gap-3">

                    <MapPin
                        size={20}
                        className="shrink-0 text-neutral-500"
                    />

                    <p className="text-sm leading-relaxed">

                        {order.address}

                    </p>

                </div>

            )}

        </section>

    );

}