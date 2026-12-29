import { lazy, Suspense } from 'react';

import {
    Routes,
    Route,
    Navigate
} from 'react-router-dom';

import { LoaderCircle } from 'lucide-react';


// Route protection
import ProtectedRoute from './ProtectedRoute';
import ManagerRoute from './ManagerRoute';
import LandingRoute from './LandingRoute';


// Page loading interface
function RouteLoading() {

    return (

        <div
            role="status"
            className="flex min-h-[40vh] items-center justify-center gap-3"
        >

            <LoaderCircle
                size={26}
                className="motion-safe:animate-spin text-neutral-500"
            />

            <span className="text-sm text-neutral-500">

                Loading page...

            </span>

        </div>

    );

}


// Reusable lazy-loading function
function lazyRoute(importPage) {

    const Component = lazy(importPage);

    return function LazyRoute(props) {

        return (

            <Suspense fallback={<RouteLoading />}>

                <Component {...props} />

            </Suspense>

        );

    };

}


// Layouts
const AdminLayout = lazyRoute(
    () => import('../layouts/AdminLayout')
);

const AuthLayout = lazyRoute(
    () => import('../layouts/AuthLayout')
);

const ShopLayout = lazyRoute(
    () => import('../layouts/ShopLayout')
);


// Authentication pages
const Login = lazyRoute(
    () => import('../pages/auth/Login')
);

const ShopRegister = lazyRoute(
    () => import('../pages/auth/Register')
);

const ForgotPassword = lazyRoute(
    () => import('../pages/auth/ForgotPassword')
);

const ResetPassword = lazyRoute(
    () => import('../pages/auth/ResetPassword')
);


// Staff pages
const Dashboard = lazyRoute(
    () => import('../pages/Dashboard')
);

const Products = lazyRoute(
    () => import('../pages/Products')
);

const Categories = lazyRoute(
    () => import('../pages/Categories')
);

const Suppliers = lazyRoute(
    () => import('../pages/Suppliers')
);

const Customers = lazyRoute(
    () => import('../pages/Customers')
);

const Inventory = lazyRoute(
    () => import('../pages/Inventory')
);

const Purchases = lazyRoute(
    () => import('../pages/Purchases')
);

const POS = lazyRoute(
    () => import('../pages/POS')
);

const Sales = lazyRoute(
    () => import('../pages/Sales')
);

const Payments = lazyRoute(
    () => import('../pages/Payments')
);

const Refunds = lazyRoute(
    () => import('../pages/Refunds')
);

const Reports = lazyRoute(
    () => import('../pages/Reports')
);

const Profile = lazyRoute(
    () => import('../pages/Profile')
);

const OnlineOrders = lazyRoute(
    () => import('../pages/OnlineOrders')
);


// Customer pages
const Home = lazyRoute(
    () => import('../pages/shop/Home')
);

const Catalog = lazyRoute(
    () => import('../pages/shop/Catalog')
);

const CustomerLogin = lazyRoute(
    () => import('../pages/shop/CustomerLogin')
);

const Cart = lazyRoute(
    () => import('../pages/shop/Cart')
);

const Checkout = lazyRoute(
    () => import('../pages/shop/Checkout')
);

const Orders = lazyRoute(
    () => import('../pages/shop/Orders')
);

const ProductDetails = lazyRoute(
    () => import('../pages/shop/ProductDetails')
);

const CustomerProfile = lazyRoute(
    () => import('../pages/shop/CustomerProfile')
);

const ChangePassword = lazyRoute(
    () => import('../pages/shop/ChangePassword')
);

const Wishlist = lazyRoute(
    () => import('../pages/shop/Wishlist')
);

const OrderDetails = lazyRoute(
    () => import('../pages/shop/OrderDetails')
);

const Addresses = lazyRoute(
    () => import('../pages/shop/Addresses')
);


// Application routes
export default function AppRoutes() {

    return (

        <Routes>

            {/* Customer website */}

            <Route element={<ShopLayout />}>

                <Route index element={<Home />} />

                <Route
                    path="shop"
                    element={<Catalog />}
                />

                <Route
                    path="shop/men"
                    element={
                        <Catalog
                            key="men"
                            categoryName="Men"
                        />
                    }
                />

                <Route
                    path="shop/women"
                    element={
                        <Catalog
                            key="women"
                            categoryName="Women"
                        />
                    }
                />

                <Route
                    path="shop/kids"
                    element={
                        <Catalog
                            key="kids"
                            categoryName="Kids"
                        />
                    }
                />

                <Route
                    path="shop/shoes"
                    element={
                        <Catalog
                            key="shoes"
                            categoryName="Shoes"
                        />
                    }
                />

                <Route
                    path="shop/bags"
                    element={
                        <Catalog
                            key="bags"
                            categoryName="Bags"
                        />
                    }
                />

                <Route
                    path="shop/products/:id"
                    element={<ProductDetails />}
                />


                {/* Customer authentication */}

                <Route
                    path="shop/login"
                    element={<CustomerLogin />}
                />

                <Route
                    path="shop/register"
                    element={<ShopRegister />}
                />

                <Route
                    path="shop/forgot-password"
                    element={<ForgotPassword />}
                />

                <Route
                    path="shop/reset-password"
                    element={<ResetPassword />}
                />


                {/* Customer account */}

                <Route
                    path="shop/profile"
                    element={<CustomerProfile />}
                />

                <Route
                    path="shop/change-password"
                    element={<ChangePassword />}
                />

                <Route
                    path="shop/wishlist"
                    element={<Wishlist />}
                />


                {/* Shopping and orders */}

                <Route
                    path="shop/cart"
                    element={<Cart />}
                />

                <Route
                    path="shop/checkout"
                    element={<Checkout />}
                />

                <Route
                    path="shop/orders"
                    element={<Orders />}
                />

                <Route
                    path="shop/orders/:id"
                    element={<OrderDetails />}
                />

            </Route>


            {/* Customer addresses */}

            <Route
                path="shop/addresses"
                element={<Addresses />}
            />


            {/* Staff login */}

            <Route element={<AuthLayout />}>

                <Route
                    path="login"
                    element={<Login />}
                />

            </Route>


            {/* Protected staff pages */}

            <Route element={<ProtectedRoute />}>

                <Route element={<AdminLayout />}>

                    <Route
                        path="staff"
                        element={<LandingRoute />}
                    />

                    <Route
                        path="pos"
                        element={<POS />}
                    />

                    <Route
                        path="sales"
                        element={<Sales />}
                    />

                    <Route
                        path="payments"
                        element={<Payments />}
                    />

                    <Route
                        path="products"
                        element={<Products />}
                    />

                    <Route
                        path="categories"
                        element={<Categories />}
                    />

                    <Route
                        path="customers"
                        element={<Customers />}
                    />

                    <Route
                        path="profile"
                        element={<Profile />}
                    />


                    {/* Administrator and manager only */}

                    <Route element={<ManagerRoute />}>

                        <Route
                            path="dashboard"
                            element={<Dashboard />}
                        />

                        <Route
                            path="online-orders"
                            element={<OnlineOrders />}
                        />

                        <Route
                            path="suppliers"
                            element={<Suppliers />}
                        />

                        <Route
                            path="purchases"
                            element={<Purchases />}
                        />

                        <Route
                            path="inventory"
                            element={<Inventory />}
                        />

                        <Route
                            path="refunds"
                            element={<Refunds />}
                        />

                        <Route
                            path="reports"
                            element={<Reports />}
                        />

                    </Route>

                </Route>

            </Route>


            {/* Page not found */}

            <Route
                path="*"
                element={<Navigate to="/" replace />}
            />

        </Routes>

    );

}