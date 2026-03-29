export default function CoursesPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">All Courses</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Course cards will be rendered here */}
        <div className="card">
          <div className="h-48 bg-gray-200 rounded-lg mb-4" />
          <h3 className="text-xl font-semibold mb-2">Sample Course</h3>
          <p className="text-gray-600 mb-4">Learn the fundamentals of programming</p>
          <button className="btn-primary w-full">Enroll Now</button>
        </div>
      </div>
    </div>
  );
}
