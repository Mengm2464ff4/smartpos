import { Link } from 'react-router-dom';

import {
    ShoppingBag,
    Package,
    Plus,
    Minus,
    Trash2,
    ArrowRight
} from 'lucide-react';

import { useShopCart } from '../../store/shopStore';

import { money } from '../../utils/format';


export default function Cart() {

    const items = useShopCart((state) => state.items);

    const quantity = useShopCart((state) => state.quantity);

    const remove = useShopCart((state) => state.remove);

    const clear = useShopCart((state) => state.clear);


    const total = items.reduce(
        (sum, item) =>
            sum + Number(item.selling_price) * item.quantity,
        0
    );


    if (!items.length) {

        return (

            <div className="shop-empty">

                <ShoppingBag size={64} />

                <h1>Your cart is empty</h1>

                <p>Add your favorite products to get started.</p>

                <Link
                    to="/shop"
                    className="btn btn-primary"
                >

                    Continue Shopping

                </Link>

            </div>

        );

    }


    return (

        <section className="shop-section">

            <div className="shop-section-heading">

                <h1>Shopping Cart</h1>

                <button
                    className="btn btn-secondary"
                    onClick={clear}
                >

                    Clear Cart

                </button>

            </div>

            <div className="shop-checkout-grid">

                <div className="shop-cart-items">

                    {items.map((item) => (

                        <article
                            className="shop-cart-item"
                            key={item.id}
                        >

                            <div className="shop-cart-image">

                                {item.image ? (

                                    <img
                                        src={item.image}
                                        alt={item.name}
                                    />

                                ) : (

                                    <Package size={36} />

                                )}

                            </div>

                            <div className="shop-cart-info">

                                <h3>{item.name}</h3>

                                <p>
                                    {money(item.selling_price)} each
                                </p>

                                <div className="shop-quantity">

                                    <button
                                        type="button"
                                        aria-label="Decrease quantity"
                                        disabled={item.quantity <= 1}
                                        onClick={() =>
                                            quantity(
                                                item.id,
                                                item.quantity - 1
                                            )
                                        }
                                    >

                                        <Minus size={16} />

                                    </button>

                                    <span>{item.quantity}</span>

                                    <button
                                        type="button"
                                        aria-label="Increase quantity"
                                        disabled={item.quantity >= 100}
                                        onClick={() =>
                                            quantity(
                                                item.id,
                                                item.quantity + 1
                                            )
                                        }
                                    >

                                        <Plus size={16} />

                                    </button>

                                </div>

                            </div>

                            <strong>

                                {money(
                                    item.selling_price * item.quantity
                                )}

                            </strong>

                            <button
                                className="shop-remove"
                                aria-label={`Remove ${item.name}`}
                                onClick={() => remove(item.id)}
                            >

                                <Trash2 size={20} />

                            </button>

                        </article>

                    ))}

                    <Link to="/shop" className="shop-link">

                        Continue Shopping

                    </Link>

                </div>

                <aside className="shop-summary">

                    <h2>Order Summary</h2>

                    <div className="shop-summary-row">

                        <span>Subtotal</span>

                        <strong>{money(total)}</strong>

                    </div>

                    <div className="shop-summary-row">

                        <span>Delivery fee</span>

                        <span>Free</span>

                    </div>

                    <div className="shop-summary-total">

                        <span>Estimated total</span>

                        <strong>{money(total)}</strong>

                    </div>

                    <Link
                        to="/shop/checkout"
                        className="customer-submit shop-checkout-button"
                    >

                        Proceed to Checkout

                        <ArrowRight size={20} />

                    </Link>

                </aside>

            </div>

        </section>

    );

}