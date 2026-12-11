import { Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { getApiErrorMessage } from "../../api/client";
import CategoryRow from "../../components/admin/CategoryRow";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import Field from "../../components/ui/Field";
import PageHeader from "../../components/ui/PageHeader";
import {
  useAdminCategories,
  useCreateCategory,
  useDeleteCategory,
  useRenameCategory,
} from "../../queries/admin.query";
import type { AdminCategoryDto } from "../../types/admin";

export default function Categories() {
  const { data: items = [], isLoading, isError, error } = useAdminCategories();
  const createMutation = useCreateCategory();
  const renameMutation = useRenameCategory();
  const deleteMutation = useDeleteCategory();

  const [name, setName] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [target, setTarget] = useState<AdminCategoryDto | null>(null);

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setValidationError("Enter a name.");
      return;
    }
    if (items.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      setValidationError("This category already exists.");
      return;
    }

    try {
      await createMutation.mutateAsync(trimmed);
      setName("");
      setValidationError(null);
    } catch (err) {
      setValidationError(getApiErrorMessage(err));
    }
  }

  const actionError = renameMutation.error ?? deleteMutation.error;

  return (
    <>
      <PageHeader
        title="Categories"
        description="Categories group courses on the browse page. A category in use can't be deleted."
      />

      {actionError && (
        <p role="alert" className="alert alert-danger mb-6 max-w-xl">
          {getApiErrorMessage(actionError)}
        </p>
      )}

      <form
        onSubmit={add}
        noValidate
        className="mb-6 flex max-w-xl flex-col gap-3 sm:flex-row sm:items-start"
      >
        <Field label="New category" error={validationError} className="flex-1">
          {(control) => (
            <input
              {...control}
              className="input"
              value={name}
              maxLength={60}
              disabled={createMutation.isPending}
              onChange={(e) => {
                setName(e.target.value);
                setValidationError(null);
              }}
            />
          )}
        </Field>
        <button
          type="submit"
          className="btn btn-primary sm:mt-7"
          disabled={createMutation.isPending}
        >
          <Plus size={16} /> Add
        </button>
      </form>

      {isLoading ? (
        <div className="h-48 max-w-xl animate-pulse rounded-lg bg-surface-muted" />
      ) : isError ? (
        <p role="alert" className="alert alert-danger max-w-xl">
          {getApiErrorMessage(error, "Failed to load categories.")}
        </p>
      ) : (
        <ul className="card max-w-xl divide-y divide-line px-5">
          {items.map((category) => (
            <CategoryRow
              key={category.id}
              category={category}
              onRename={(newName) =>
                renameMutation.mutate({ id: category.id, name: newName })
              }
              onDelete={() => setTarget(category)}
            />
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={target !== null}
        title="Delete this category?"
        tone="danger"
        confirmLabel="Delete category"
        onCancel={() => setTarget(null)}
        onConfirm={() => {
          if (target) {
            deleteMutation.mutate(target.id);
          }
          setTarget(null);
        }}
      >
        <p>
          <strong className="text-ink">{target?.name}</strong> will be removed.
        </p>
      </ConfirmDialog>
    </>
  );
}
