import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';

import { AuthProvider } from './context/AuthContext.jsx';

import Layout from './components/Layout';
import PrivateRoute from './components/PrivateRoute';

const Login = lazy(() => import('./pages/Login.jsx'));
const Register = lazy(() => import('./pages/Register.jsx'));
const Home = lazy(() => import('./pages/Home.jsx'));
const MapPage = lazy(() => import('./pages/MapPage.jsx'));
const TreeDetails = lazy(() => import('./pages/TreeDetails.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));
const TreeRegistration = lazy(() => import('./pages/TreeRegistration.jsx'));
const MunicipalDashboard = lazy(() => import('./pages/MunicipalDashboard.jsx'));
const ConditionReport = lazy(() => import('./pages/ConditionReport.jsx'));
const Notifications = lazy(() => import('./pages/Notifications.jsx'));
const TreeAdoption = lazy(() => import('./pages/TreeAdoption.jsx'));
const VolunteerDashboard = lazy(() => import('./pages/VolunteerDashboard.jsx'));
const MaintenanceDashboard = lazy(() => import('./pages/MaintenanceDashboard.jsx'));

/* TEMP pages */
const Contact = () => <div className="p-10 text-center text-xl">Contact Page</div>;
const Privacy = () => <div className="p-10 text-center text-xl">Privacy Policy</div>;
const About = () => (
  <main className="mx-auto max-w-3xl px-4 py-16">
    <h1 className="text-3xl font-bold text-gray-900">About TreeOrbit</h1>
    <p className="mt-4 leading-7 text-gray-700">
      TreeOrbit helps communities track registered trees, report conditions with photos, and give municipal officers a reviewable record to guide care.
    </p>
    <Link to="/map" className="mt-6 inline-block font-semibold text-green-800 underline">Explore the tree map</Link>
  </main>
);
const NotFound = () => (
  <main className="mx-auto max-w-xl px-4 py-20 text-center">
    <h1 className="text-3xl font-bold text-gray-900">Page not found</h1>
    <p className="mt-3 text-gray-600">The page may have moved or the address may be incorrect.</p>
    <Link to="/" className="mt-6 inline-block font-semibold text-green-800 underline">Return to TreeOrbit</Link>
  </main>
);

function App() {

  return (

    <AuthProvider>

      <Router>

        <Layout>

          <Suspense fallback={<main className="p-8 text-center text-gray-600" aria-busy="true">Loading pageâ€¦</main>}>
            <Routes>

            {/* PUBLIC ROUTES */}

            <Route path="/" element={<Home />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/tree/:id" element={<TreeDetails />} />

            <Route path="/contact" element={<Contact />} />
            <Route path="/about" element={<About />} />
            <Route path="/privacy" element={<Privacy />} />

            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* PRIVATE ROUTES */}

            <Route element={<PrivateRoute />}>

              <Route path="/profile" element={<Profile />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/report" element={<ConditionReport />} />
              <Route path="/adopt" element={<TreeAdoption />} />

            </Route>

            {/* VOLUNTEER / OFFICER */}

            <Route element={<PrivateRoute allowedRoles={['volunteer','officer']} />}>

              <Route path="/register-tree" element={<TreeRegistration />} />

            </Route>

            <Route element={<PrivateRoute allowedRoles={['volunteer']} />}>
              <Route path="/volunteer" element={<VolunteerDashboard />} />
            </Route>

            <Route element={<PrivateRoute allowedRoles={['volunteer', 'officer']} />}>
              <Route path="/maintenance" element={<MaintenanceDashboard />} />
            </Route>

            {/* OFFICER ONLY */}

            <Route element={<PrivateRoute allowedRoles={['officer']} />}>

              <Route path="/dashboard" element={<MunicipalDashboard />} />

            </Route>

            <Route path="*" element={<NotFound />} />

            </Routes>
          </Suspense>

        </Layout>

      </Router>

    </AuthProvider>

  );

}

export default App;
