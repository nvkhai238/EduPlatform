import { Link } from "react-router-dom";
import { Play, Users, Award, Bot } from "lucide-react";

export default function HomePage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-primary-300 to-primary-700 text-white py-20">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-5xl font-bold mb-6">Learn Anything, Anytime with AI</h1>
          <p className="text-xl mb-8 max-w-2xl mx-auto">Join our courses taught by expert instructors with AI-powered learning</p>
          <div className="space-x-4">
            <Link to="/courses" className="btn-primary bg-white text-primary-600 hover:bg-gray-100">
              Explore Courses
            </Link>
            <Link to="/register" className="btn-primary bg-transparent border-2 border-white hover:bg-white hover:text-primary-600">
              Get Started Free
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12">Why Choose EduPlatform?</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="card text-center">
              <Play className="h-12 w-12 text-primary-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">HD Video Courses</h3>
              <p className="text-gray-600">High-quality video content from expert instructors</p>
            </div>
            <div className="card text-center">
              <Users className="h-12 w-12 text-primary-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Interactive Learning</h3>
              <p className="text-gray-600">Engage with peers and instructors</p>
            </div>
            <div className="card text-center">
              <Award className="h-12 w-12 text-primary-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Certificates</h3>
              <p className="text-gray-600">Earn recognized certificates upon completion</p>
            </div>
            <div className="card text-center">
              <Bot className="h-12 w-12 text-primary-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">AI Assistant</h3>
              <p className="text-gray-600">24/7 AI-powered learning support</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gray-100 py-16">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Start Learning?</h2>
          <p className="text-xl text-gray-600 mb-8">Join thousands of students learning on EduPlatform</p>
          <Link to="/register" className="btn-primary">
            Sign Up Now
          </Link>
        </div>
      </section>
    </div>
  );
}
