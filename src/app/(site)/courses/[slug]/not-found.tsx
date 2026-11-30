import Link from "next/link";

export default function CourseNotFound() {
  return (
    <section className="flex min-h-[70vh] items-center bg-bg pt-32">
      <div className="container-x">
        <p className="eyebrow">404 · Course</p>
        <h1 className="display-3 mt-4 max-w-xl">This course isn&apos;t available.</h1>
        <p className="lede mt-4 max-w-md">It may have been renamed or isn&apos;t open for enrolment yet.</p>
        <Link href="/courses" className="mt-8 inline-flex h-11 items-center rounded-full bg-fg px-6 text-[14px] font-medium text-bg-deep hover:bg-accent">
          Browse all courses
        </Link>
      </div>
    </section>
  );
}
