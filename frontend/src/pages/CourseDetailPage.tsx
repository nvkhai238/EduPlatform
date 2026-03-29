import { useParams } from "react-router-dom";

export default function CourseDetailPage() {
  const { id } = useParams();

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-4">Course Details - {id}</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="aspect-video bg-gray-900 rounded-lg mb-6" />
          <h2 className="text-2xl font-semibold mb-4">About this course</h2>
          <p className="text-gray-600">Course description will appear here...</p>
        </div>
        <div>
          <div className="card sticky top-20">
            <h3 className="text-xl font-semibold mb-4">Course Info</h3>
            <p className="mb-4">Instructor: John Doe</p>
            <p className="mb-4">Duration: 10 hours</p>
            <button className="btn-primary w-full">Enroll Now</button>
          </div>
        </div>
      </div>
    </div>
  );
}
