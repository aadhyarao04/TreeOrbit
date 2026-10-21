import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Map as MapIcon, QrCode, Bell, User } from 'lucide-react';
import { useAuth } from '../context/useAuth';

const MobileNav = () => {
  const location = useLocation();
  const { user } = useAuth();

  const navItems = [
    { name: 'Home', path: '/', icon: Home },
    { name: 'Map', path: '/map', icon: MapIcon },
  ];

  if (user) {
    navItems.push({ name: 'Scan', path: '/report', icon: QrCode });
    navItems.push({ name: 'Alerts', path: '/notifications', icon: Bell });
    navItems.push({ name: 'Profile', path: '/profile', icon: User });
  } else {
    navItems.push({ name: 'Login', path: '/login', icon: User });
  }

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
      <div className="flex justify-around items-center h-16 px-2">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              to={item.path}
              className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${isActive ? 'text-[#2E7D32]' : 'text-gray-500 hover:text-gray-900 transition'}`}
            >
              <Icon size={22} strokeWidth={isActive ? 2.5 : 2} className={isActive ? 'transform scale-110 transition-transform' : ''} />
              <span className={`text-[10px] ${isActive ? 'font-bold' : 'font-medium'}`}>{item.name}</span>
            </Link>
          )
        })}
      </div>
    </div>
  );
};

export default MobileNav;
