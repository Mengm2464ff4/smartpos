import { NavLink } from 'react-router-dom';

import {
    Store,
    LayoutDashboard,
    ShoppingCart,
    Package,
    PackageCheck,
    Tags,
    Truck,
    Users,
    Boxes,
    ClipboardList,
    Receipt,
    Wallet,
    ChartNoAxesCombined,
    ShieldCheck,
    RotateCcw,
    UserRound
} from 'lucide-react';

import { useAuth, isManager } from '../../store/authStore';


const sections = [

    [
        'Workspace',
        [
            ['/dashboard', 'Dashboard', LayoutDashboard, true],
            ['/pos', 'Point of sale', ShoppingCart],
            ['/sales', 'Sales history', Receipt],
            ['/payments', 'Payments', Wallet],

            // Online order management
            ['/online-orders', 'Online Orders', PackageCheck, true]
        ]
    ],

    [
        'Management',
        [
            ['/products', 'Products', Package],
            ['/categories', 'Categories', Tags],
            ['/customers', 'Customers', Users],
            ['/suppliers', 'Suppliers', Truck, true],
            ['/purchases', 'Purchases', ClipboardList, true],
            ['/inventory', 'Inventory', Boxes, true],
            ['/refunds', 'Refunds', RotateCcw, true],
            ['/reports', 'Reports', ChartNoAxesCombined, true]
        ]
    ],

    [
        'Account',
        [
            ['/profile', 'My account', UserRound]
        ]
    ]

];


export default function Sidebar({ open, onClose }) {

    const user = useAuth(state => state.user);


    return (

        <aside className={`sidebar ${open ? 'open' : ''}`}>

            {/* Brand */}

            <div className="brand">

                <span className="brandmark">

                    <Store size={23} />

                </span>

                SmartPOS

            </div>


            {/* Navigation */}

            {sections.map(([group, links]) => (

                <div key={group}>

                    <div className="nav-label">

                        {group}

                    </div>

                    {links
                        .filter(link => !link[3] || isManager(user))
                        .map(([path, label, Icon]) => (

                            <NavLink
                                key={path}

                                to={path}

                                onClick={onClose}

                                className={({ isActive }) =>
                                    `nav-link ${isActive ? 'active' : ''}`
                                }
                            >

                                <Icon size={17} />

                                {label}

                            </NavLink>

                        ))}

                </div>

            ))}


            {/* Footer */}

            <div className="sidebar-footer">

                <div className="nav-link">

                    <ShieldCheck size={16} />

                    Local workspace · v1.0

                </div>

            </div>

        </aside>

    );

}