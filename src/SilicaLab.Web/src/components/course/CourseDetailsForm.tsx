import { useCategories } from "../../queries/courses.query";
import { COURSE_LEVELS, type CourseDetailsDto } from "../../types/courses";
import Field from "../ui/Field";

export default function CourseDetailsForm({
  course,
}: {
  course?: CourseDetailsDto;
}) {
  const { data: categories = [], isLoading: categoriesLoading } =
    useCategories();

  return (
    <section className="space-y-5 pb-8">
      <h2 className="section-title">Details</h2>
      <Field label="Title">
        {(control) => (
          <input
            {...control}
            name="title"
            className="input"
            defaultValue={course?.title}
            maxLength={150}
            required
          />
        )}
      </Field>
      <Field label="Description">
        {(control) => (
          <textarea
            {...control}
            name="description"
            className="input min-h-28"
            defaultValue={course?.description}
            maxLength={2000}
            required
          />
        )}
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Category">
          {(control) => (
            <select
              {...control}
              name="categoryId"
              className="input"
              key={
                categoriesLoading ? "loading" : (course?.categoryId ?? "new")
              }
              defaultValue={course?.categoryId ?? ""}
              required
            >
              {categoriesLoading && (
                <option value="" disabled>
                  Loading categories...
                </option>
              )}
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Level">
          {(control) => (
            <select
              {...control}
              name="level"
              className="input"
              defaultValue={course?.level ?? "Beginner"}
            >
              {COURSE_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
    </section>
  );
}
