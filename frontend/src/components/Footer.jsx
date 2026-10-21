import React from 'react';
import { Link } from 'react-router-dom';
import { TreePine } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-gray-900 text-gray-300 py-10 border-t border-gray-800 pb-24 md:pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center gap-6">
        <div className="flex space-x-8 text-center">
            <Link to="/contact" className="hover:text-[#81C784] transition text-sm font-medium">Contact</Link>
            <Link to="/about" className="hover:text-[#81C784] transition text-sm font-medium">About</Link>
            <Link to="/privacy" className="hover:text-[#81C784] transition text-sm font-medium">Privacy</Link>
        </div>
      </div>
      <div className="mt-8 pt-6 border-t border-gray-800 text-center text-sm text-gray-500 max-w-7xl mx-auto px-4">
        &copy; {new Date().getFullYear()} TreeOrbit. All rights reserved.
      </div>
    </footer>
  );
};

export default Footer;
