import React from 'react';
import { Link } from 'react-router-dom';
import { Map, Camera, Activity, Leaf, ShieldAlert, BadgeCheck } from 'lucide-react';

const FeatureCard = ({ icon: Icon, title, description }) => (
  <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
    <div className="w-12 h-12 bg-[#81C784]/20 rounded-xl flex items-center justify-center mb-4 text-[#2E7D32]">
      {React.createElement(Icon, { size: 24 })}
    </div>
    <h3 className="text-xl font-bold text-gray-900 mb-2">{title}</h3>
    <p className="text-gray-600">{description}</p>
  </div>
);

const StepCard = ({ number, title, description }) => (
  <div className="flex flex-col items-center text-center max-w-xs">
    <div className="w-16 h-16 bg-[#2E7D32] text-white rounded-full flex items-center justify-center text-2xl font-bold mb-4 border-4 border-[#81C784]/30 shadow-lg">
      {number}
    </div>
    <h3 className="text-lg font-bold text-gray-900 mb-2">{title}</h3>
    <p className="text-gray-600 text-sm">{description}</p>
  </div>
);

const Home = () => {
  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="relative bg-[#2E7D32] text-white overflow-hidden">
        <div className="absolute inset-0 bg-black/20 z-0"></div>
        {/* Placeholder for actual background image, for now using a gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#1B5E20]/90 to-[#2E7D32]/80 z-0"></div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32 lg:flex lg:items-center lg:justify-between">
          <div className="lg:w-1/2">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight mb-6">
              Track Trees. <br />
              <span className="text-[#81C784]">Protect Nature.</span>
            </h1>
            <p className="text-lg md:text-xl text-gray-100 mb-10 max-w-2xl font-light">
              Help monitor planted trees in your city.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                to="/map"
                className="inline-flex justify-center items-center px-8 py-3.5 border border-transparent text-base font-bold rounded-lg text-[#1B5E20] bg-white hover:bg-gray-50 transition-colors shadow-lg"
              >
                View Map
              </Link>
              <Link
                to="/register"
                className="inline-flex justify-center items-center px-8 py-3.5 border-2 border-[#81C784] text-base font-bold rounded-lg text-white hover:bg-[#81C784]/10 transition-colors"
              >
                Join the Community
              </Link>
            </div>
          </div>

          <div className="hidden lg:block lg:w-1/2 relative mt-12 lg:mt-0">
            {/* Abstract tree representation for styling without external images initially */}
            <div className="w-full h-80 bg-gradient-to-tr from-[#81C784]/20 to-white/10 rounded-3xl border border-white/20 backdrop-blur-sm flex items-center justify-center relative overflow-hidden">
                <Leaf size={120} className="text-[#81C784]/40 absolute -bottom-10 -right-10" />
                <Leaf size={80} className="text-[#81C784]/30 absolute top-10 left-10 transform -rotate-45" />
                <div className="text-center">
                    <div className="inline-flex items-center justify-center p-4 bg-white/20 rounded-2xl backdrop-blur-md border border-white/30 shadow-xl">
                        <Map size={48} className="text-white" />
                    </div>
                </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">Platform Features</h2>
            <p className="text-gray-600 max-w-2xl mx-auto">Everything you need to help your community grow greener and healthier.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <FeatureCard
              icon={Map}
              title="ðŸŒ Tree Mapping"
              description="View all planted trees on an interactive map. Easily locate trees in your neighborhood."
            />
            <FeatureCard
              icon={Camera}
              title="ðŸ“· Photo Reporting"
              description="Upload tree photos and report their condition. Help identify trees that need care."
            />
            <FeatureCard
              icon={Activity}
              title="ðŸ“Š Survival Tracking"
              description="Monitor tree survival rates in your city. Authorities can view detailed analytics."
            />
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">How It Works</h2>
            <div className="w-24 h-1 bg-[#2E7D32] mx-auto rounded-full"></div>
          </div>

          <div className="flex flex-col md:flex-row justify-center items-center md:items-start space-y-12 md:space-y-0 md:space-x-12 relative lg:px-20">
            {/* Connecting Line (hidden on mobile) */}
            <div className="hidden md:block absolute top-[28px] left-[20%] right-[20%] h-1 bg-gray-200 -z-10"></div>

            <StepCard
              number="1"
              title="Trees are planted"
              description="Volunteers or authorities plant saplings and register them on the platform with QR codes."
            />

            <StepCard
              number="2"
              title="Citizens monitor"
              description="Citizens can submit a photo and condition report for an officer to review."
            />

            <StepCard
              number="3"
              title="Authorities maintain trees"
              description="Officers review reports and use verified conditions to guide tree care."
            />
          </div>
        </div>
      </section>

      {/* Call to Action Wrapper */}
      <section className="bg-[#81C784]/20 py-16 text-center">
         <div className="max-w-3xl mx-auto px-4">
            <h2 className="text-3xl font-bold text-[#1B5E20] mb-6">Ready to make a difference?</h2>
            <Link
              to="/register"
              className="inline-flex justify-center items-center px-8 py-3 border border-transparent text-lg font-bold rounded-lg text-white bg-[#2E7D32] hover:bg-[#1B5E20] transition-colors shadow-md"
            >
              Get Started Now
            </Link>
         </div>
      </section>
    </div>
  );
};

export default Home;
