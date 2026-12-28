import { useState } from 'react';

import { Outlet } from 'react-router-dom';

import Sidebar from '../components/common/Sidebar';

import Navbar from '../components/common/Navbar';


export default function AdminLayout() {

    const [open, setOpen] = useState(false);


    function closeMenu() {

        setOpen(false);

    }


    function toggleMenu() {

        setOpen(previous => !previous);

    }


    return (

        <div className="shell">

            {open && (

                <div
                    className="mobile-overlay"
                    onClick={closeMenu}
                />

            )}


            <Sidebar
                open={open}
                onClose={closeMenu}
            />


            <div className="workspace">

                <Navbar onToggleMenu={toggleMenu} />

                <main className="main">

                    <Outlet />

                </main>

            </div>

        </div>

    );

}