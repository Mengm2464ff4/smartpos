import {
    Routes,
    Route,
    Navigate
} from 'react-router-dom';


// Layouts
import AdminLayout from '../layouts/AdminLayout';
import AuthLayout from '../layouts/AuthLayout';
import ShopLayout from '../layouts/ShopLayout';


// Route protection
import ProtectedRoute from './ProtectedRoute';
import ManagerRoute from './ManagerRoute';
import LandingRoute from './LandingRoute';


// Authentication pages
import Login from '../pages/auth/Login';
import ShopRegister from '../pages/auth/Register';
import ForgotPassword from '../pages/auth/ForgotPassword';
import ResetPassword from '../pages/auth/ResetPassword';


// Staff pages
import Dashboard from '../pages/Dashboard';
import Products from '../pages/Products';
import Categories from '../pages/Categories';
import Suppliers from '../pages/Suppliers';
import Customers from '../pages/Customers';
import Inventory from '../pages/Inventory';
import Purchases from '../pages/Purchases';
import POS from '../pages/POS';
import Sales from '../pages/Sales';
import Payments from '../pages/Payments';
import Refunds from '../pages/Refunds';
import Reports from '../pages/Reports';
import Profile from '../pages/Profile';
import OnlineOrders from '../pages/OnlineOrders';
import Addresses from '../pages/shop/Addresses';

// Customer pages
import Home from '../pages/shop/Home';
import Catalog from '../pages/shop/Catalog';
import CustomerLogin from '../pages/shop/CustomerLogin';
import Cart from '../pages/shop/Cart';
import Checkout from '../pages/shop/Checkout';
import Orders from '../pages/shop/Orders';
import ProductDetails from '../pages/shop/ProductDetails';
import CustomerProfile from '../pages/shop/CustomerProfile';
import ChangePassword from '../pages/shop/ChangePassword';
import Wishlist from '../pages/shop/Wishlist';
import OrderDetails from '../pages/shop/OrderDetails';


export default function AppRoutes() {

    return (

        <Routes>

            {/* Customer website */}

            <Route element={<ShopLayout />}>

                <Route index element={<Home />} />

                <Route path="shop" element={<Catalog />} />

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

                    <Route path="pos" element={<POS />} />

                    <Route path="sales" element={<Sales />} />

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