import { FormEvent, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, ChevronDown, ChevronUp, Eye, FileText, ListChecks, Pencil, PlayCircle, Plus, Trash2 } from "lucide-react";
import QuizEditor from "./QuizEditor";
import api, { apiError } from "@/lib/api";
import type { Category, CourseDetail, Lesson, LessonType, Level, Section } from "@/lib/types";
import { ErrorBox, Loading, PageHeader, inputClass, labelClass } from "@/components/common";

type CourseForm = { title: string; description: string; level: Level; price: number; categoryId: string; thumbnail: string; isPublished: boolean };

function CourseDetailsForm({ course, onSaved }: { course?: CourseDetail; onSaved: (id: string) => void }) {
  const categories = useQuery({ queryKey: ["categories"], queryFn: async () => (await api.get<Category[]>("/courses/categories")).data });
  const [form, setForm] = useState<CourseForm>({
    title: course?.title || "",
    description: course?.description || "",
    level: course?.level || "BEGINNER",
    price: course?.price || 0,
    categoryId: course?.categoryId || "",
    thumbnail: course?.thumbnail || "",
    isPublished: course?.isPublished || false,
  });
  const set = <K extends keyof CourseForm>(key: K, value: CourseForm[K]) => setForm((f) => ({ ...f, [key]: value }));

  const save = useMutation({
    mutationFn: async () => {
      const body = { ...form, categoryId: form.categoryId || null, thumbnail: form.thumbnail.trim() || null, price: Number(form.price) || 0 };
      return (course ? await api.patch(`/courses/${course.id}`, body) : await api.post("/courses", body)).data as { id: string };
    },
    onSuccess: (saved) => {
      toast.success(course ? "Course saved" : "Course created. Now add sections and lessons.");
      onSaved(saved.id);
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate();
  };

  return (
    <form onSubmit={submit} className="card space-y-4">
      <h2 className="text-lg font-bold text-slate-900">Course details</h2>
      <div>
        <label htmlFor="c-title" className={labelClass}>
          Title
        </label>
        <input id="c-title" required value={form.title} onChange={(e) => set("title", e.target.value)} className={inputClass} />
      </div>
      <div>
        <label htmlFor="c-desc" className={labelClass}>
          Description
        </label>
        <textarea id="c-desc" required rows={4} value={form.description} onChange={(e) => set("description", e.target.value)} className={inputClass} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="c-level" className={labelClass}>
            Level
          </label>
          <select id="c-level" value={form.level} onChange={(e) => set("level", e.target.value as Level)} className={inputClass}>
            <option value="BEGINNER">Beginner</option>
            <option value="INTERMEDIATE">Intermediate</option>
            <option value="ADVANCED">Advanced</option>
          </select>
        </div>
        <div>
          <label htmlFor="c-cat" className={labelClass}>
            Category
          </label>
          <select id="c-cat" value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)} className={inputClass}>
            <option value="">None</option>
            {categories.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="c-price" className={labelClass}>
            Price (USD, 0 = free)
          </label>
          <input id="c-price" type="number" min={0} step={1000} value={form.price} onChange={(e) => set("price", Number(e.target.value))} className={inputClass} />
        </div>
      </div>
      <div>
        <label htmlFor="c-thumb" className={labelClass}>
          Thumbnail URL (optional)
        </label>
        <input id="c-thumb" type="url" value={form.thumbnail} onChange={(e) => set("thumbnail", e.target.value)} placeholder="https://..." className={inputClass} />
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
        <input type="checkbox" checked={form.isPublished} onChange={(e) => set("isPublished", e.target.checked)} className="h-4 w-4 accent-blue-600" />
        Published (visible in the catalog and indexed for the AI tutor)
      </label>
      <button type="submit" className="btn-primary" disabled={save.isPending}>
        {save.isPending ? "Saving..." : course ? "Save details" : "Create course"}
      </button>
    </form>
  );
}

type LessonDraft = { title: string; type: LessonType; duration: number; isFree: boolean; videoUrl: string; description: string; content: string };

function LessonForm({ lesson, sectionId, nextPosition, onDone }: { lesson?: Lesson; sectionId: string; nextPosition: number; onDone: () => void }) {
  const [form, setForm] = useState<LessonDraft>({
    title: lesson?.title || "",
    type: lesson?.type || "TEXT",
    duration: lesson?.duration || 10,
    isFree: lesson?.isFree || false,
    videoUrl: lesson?.videoUrl || "",
    description: lesson?.description || "",
    content: lesson?.content || "",
  });
  const [file, setFile] = useState<File | null>(null);
  const set = <K extends keyof LessonDraft>(key: K, value: LessonDraft[K]) => setForm((f) => ({ ...f, [key]: value }));

  const save = useMutation({
    mutationFn: async () => {
      if (file && !lesson) {
        // New video lesson from a file: the upload endpoint stores the file and creates the lesson.
        const data = new FormData();
        data.append("video", file);
        data.append("title", form.title);
        data.append("description", form.description);
        data.append("sectionId", sectionId);
        data.append("position", String(nextPosition));
        data.append("isFree", String(form.isFree));
        data.append("duration", String(form.duration));
        const created = (await api.post("/videos/upload", data, { headers: { "Content-Type": "multipart/form-data" } })).data as Lesson;
        if (form.content.trim()) await api.patch(`/lessons/${created.id}`, { content: form.content });
        return;
      }
      const body = {
        title: form.title,
        type: form.type,
        duration: Number(form.duration) || 0,
        isFree: form.isFree,
        videoUrl: form.videoUrl.trim() || null,
        description: form.description.trim() || null,
        content: form.content.trim() || null,
      };
      if (lesson) await api.patch(`/lessons/${lesson.id}`, body);
      else await api.post(`/sections/${sectionId}/lessons`, body);
    },
    onSuccess: () => {
      toast.success(lesson ? "Lesson saved" : "Lesson added");
      onDone();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const prefix = lesson?.id || `new-${sectionId}`;
  return (
    <form
      className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/40 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <div className="grid gap-3 sm:grid-cols-[1fr_140px_110px]">
        <div>
          <label htmlFor={`${prefix}-title`} className={labelClass}>
            Lesson title
          </label>
          <input id={`${prefix}-title`} required value={form.title} onChange={(e) => set("title", e.target.value)} className={inputClass} />
        </div>
        <div>
          <label htmlFor={`${prefix}-type`} className={labelClass}>
            Type
          </label>
          <select id={`${prefix}-type`} value={form.type} onChange={(e) => set("type", e.target.value as LessonType)} className={inputClass}>
            <option value="TEXT">Text</option>
            <option value="VIDEO">Video</option>
          </select>
        </div>
        <div>
          <label htmlFor={`${prefix}-dur`} className={labelClass}>
            Minutes
          </label>
          <input id={`${prefix}-dur`} type="number" min={0} value={form.duration} onChange={(e) => set("duration", Number(e.target.value))} className={inputClass} />
        </div>
      </div>
      {form.type === "VIDEO" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={`${prefix}-url`} className={labelClass}>
              Video URL (YouTube or MP4 link)
            </label>
            <input id={`${prefix}-url`} value={form.videoUrl} onChange={(e) => set("videoUrl", e.target.value)} disabled={Boolean(file)} className={inputClass} />
          </div>
          {!lesson && (
            <div>
              <label htmlFor={`${prefix}-file`} className={labelClass}>
                ...or upload a video file
              </label>
              <input id={`${prefix}-file`} type="file" accept="video/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white" />
            </div>
          )}
        </div>
      )}
      <div>
        <label htmlFor={`${prefix}-desc`} className={labelClass}>
          Short description
        </label>
        <input id={`${prefix}-desc`} value={form.description} onChange={(e) => set("description", e.target.value)} className={inputClass} />
      </div>
      <div>
        <label htmlFor={`${prefix}-content`} className={labelClass}>
          Lesson content / transcript (the AI tutor answers from this text)
        </label>
        <textarea id={`${prefix}-content`} rows={8} value={form.content} onChange={(e) => set("content", e.target.value)} placeholder="Write the lesson. Separate paragraphs with a blank line." className={inputClass} />
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
        <input type="checkbox" checked={form.isFree} onChange={(e) => set("isFree", e.target.checked)} className="h-4 w-4 accent-blue-600" />
        Free preview (visible without enrolling)
      </label>
      <div className="flex gap-2">
        <button type="submit" className="btn-primary" disabled={save.isPending}>
          {save.isPending ? "Saving..." : "Save lesson"}
        </button>
        <button type="button" className="btn-secondary" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function SectionBlock({ section, index, total, onMove, onChanged }: { section: Section; index: number; total: number; onMove: (direction: -1 | 1) => void; onChanged: () => void }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [title, setTitle] = useState(section.title);

  const mutate = useMutation({
    mutationFn: (fn: () => Promise<unknown>) => fn(),
    onSuccess: onChanged,
    onError: (err) => toast.error(apiError(err)),
  });

  const done = () => {
    setEditing(null);
    onChanged();
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center gap-2 bg-slate-50 px-4 py-3">
        {renaming ? (
          <form
            className="flex flex-1 gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              mutate.mutate(() => api.patch(`/sections/${section.id}`, { title }));
              setRenaming(false);
            }}
          >
            <label htmlFor={`sec-${section.id}`} className="sr-only">
              Section title
            </label>
            <input id={`sec-${section.id}`} value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} autoFocus />
            <button type="submit" className="btn-primary !px-3">
              Save
            </button>
          </form>
        ) : (
          <h3 className="flex-1 font-bold text-slate-800">
            {index + 1}. {section.title}
          </h3>
        )}
        <div className="flex gap-1">
          <button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-white disabled:opacity-30" aria-label="Move section up" disabled={index === 0} onClick={() => onMove(-1)}>
            <ChevronUp className="h-4 w-4" />
          </button>
          <button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-white disabled:opacity-30" aria-label="Move section down" disabled={index === total - 1} onClick={() => onMove(1)}>
            <ChevronDown className="h-4 w-4" />
          </button>
          <button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-white" aria-label="Rename section" onClick={() => setRenaming((r) => !r)}>
            <Pencil className="h-4 w-4" />
          </button>
          <button type="button" className="rounded-lg p-2 text-red-500 hover:bg-white" aria-label="Delete section" onClick={() => window.confirm(`Delete section "${section.title}" and all its lessons?`) && mutate.mutate(() => api.delete(`/sections/${section.id}`))}>
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
      <ul className="divide-y divide-slate-100">
        {section.lessons.map((lesson) => (
          <li key={lesson.id} className="px-4 py-3">
            {editing === lesson.id ? (
              <LessonForm lesson={lesson} sectionId={section.id} nextPosition={lesson.position} onDone={done} />
            ) : editing === `quiz:${lesson.id}` ? (
              <QuizEditor lessonId={lesson.id} lessonTitle={lesson.title} onDone={done} />
            ) : (
              <div className="flex items-center gap-3 text-sm">
                {lesson.type === "VIDEO" ? <PlayCircle className="h-4 w-4 shrink-0 text-blue-600" /> : lesson.type === "QUIZ" ? <ListChecks className="h-4 w-4 shrink-0 text-blue-600" /> : <FileText className="h-4 w-4 shrink-0 text-blue-600" />}
                <span className="min-w-0 flex-1 truncate text-slate-700">{lesson.title}</span>
                {lesson.isFree && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">Free</span>}
                {!lesson.content && lesson.type !== "QUIZ" && <span className="hidden rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 sm:inline">No text for AI</span>}
                <span className="text-xs text-slate-400">{lesson.duration || 0} min</span>
                {lesson.type === "QUIZ" && (
                  <button type="button" className="rounded-lg px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50" onClick={() => setEditing(`quiz:${lesson.id}`)}>
                    Edit questions
                  </button>
                )}
                <button type="button" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label={`Edit ${lesson.title}`} onClick={() => setEditing(lesson.id)}>
                  <Pencil className="h-4 w-4" />
                </button>
                <button type="button" className="rounded-lg p-1.5 text-red-500 hover:bg-red-50" aria-label={`Delete ${lesson.title}`} onClick={() => window.confirm(`Delete lesson "${lesson.title}"?`) && mutate.mutate(() => api.delete(`/lessons/${lesson.id}`))}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}
          </li>
        ))}
        <li className="px-4 py-3">
          {editing === "new" ? (
            <LessonForm sectionId={section.id} nextPosition={section.lessons.length} onDone={done} />
          ) : (
            <button type="button" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:text-blue-900" onClick={() => setEditing("new")}>
              <Plus className="h-4 w-4" /> Add lesson
            </button>
          )}
        </li>
      </ul>
    </div>
  );
}

export default function CourseEditor() {
  const { id } = useParams();
  const isNew = !id || id === "new";
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [sectionTitle, setSectionTitle] = useState("");

  const course = useQuery({
    queryKey: ["studio-course", id],
    queryFn: async () => (await api.get<CourseDetail>(`/courses/${id}`)).data,
    enabled: !isNew,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["studio-course", id] });
    queryClient.invalidateQueries({ queryKey: ["studio-courses"] });
    queryClient.invalidateQueries({ queryKey: ["course"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  };

  // Swaps two neighbours and renumbers by index, which also repairs any duplicate order values.
  const move = useMutation({
    mutationFn: async ({ index, direction }: { index: number; direction: -1 | 1 }) => {
      const ids = course.data!.sections.map((s) => s.id);
      [ids[index], ids[index + direction]] = [ids[index + direction], ids[index]];
      await Promise.all(ids.map((sectionId, order) => api.patch(`/sections/${sectionId}`, { order })));
    },
    onSuccess: refresh,
    onError: (err) => toast.error(apiError(err)),
  });

  const addSection = useMutation({
    mutationFn: () => api.post(`/courses/${id}/sections`, { title: sectionTitle }),
    onSuccess: () => {
      setSectionTitle("");
      refresh();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  if (!isNew && course.isLoading) return <Loading />;
  if (!isNew && (course.error || !course.data)) return <ErrorBox message={apiError(course.error, "Course not found.")} />;
  if (!isNew && course.data && !course.data.access.canManage) return <ErrorBox message="You can only edit your own courses." />;

  return (
    <div className="space-y-6">
      <Link to="/studio/courses" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:text-blue-900">
        <ArrowLeft className="h-4 w-4" /> All courses
      </Link>
      <PageHeader
        eyebrow="Course editor"
        title={isNew ? "New course" : course.data!.title}
        actions={
          !isNew && (
            <Link to={`/courses/${id}`} className="btn-secondary gap-2">
              <Eye className="h-4 w-4" /> Preview
            </Link>
          )
        }
      />

      <CourseDetailsForm
        key={course.data?.updatedAt || "new"}
        course={course.data}
        onSaved={(savedId) => {
          refresh();
          if (isNew) navigate(`/studio/courses/${savedId}`, { replace: true });
        }}
      />

      {!isNew && course.data && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Curriculum</h2>
          {course.data.sections.map((section, i) => (
            <SectionBlock key={section.id} section={section} index={i} total={course.data!.sections.length} onMove={(direction) => move.mutate({ index: i, direction })} onChanged={refresh} />
          ))}
          <form
            className="card flex gap-2 !p-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (sectionTitle.trim()) addSection.mutate();
            }}
          >
            <label htmlFor="new-section" className="sr-only">
              New section title
            </label>
            <input id="new-section" value={sectionTitle} onChange={(e) => setSectionTitle(e.target.value)} placeholder="New section title, e.g. Getting started" className={inputClass} />
            <button type="submit" className="btn-primary shrink-0 gap-1" disabled={addSection.isPending}>
              <Plus className="h-4 w-4" /> Add section
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
