import { useState, type ChangeEvent, type FocusEvent, type FormEvent } from "react";
import type { ZodType } from "zod";

type Errors = Partial<Record<string, string>>;

/** The first problem with each field, keyed by input name. */
function check(schema: ZodType, form: HTMLFormElement): Errors {
  const parsed = schema.safeParse(Object.fromEntries(new FormData(form)));
  const errors: Errors = {};
  for (const issue of parsed.error?.issues ?? []) errors[String(issue.path[0])] ??= issue.message;
  return errors;
}

/**
 * Checks a form against the schema its server action uses, so problems show next
 * to the field without a round trip. Spread `formProps` on the <form>.
 *
 * A field is checked when you move on to the next one, and everything on submit.
 * A shown error goes away as soon as the value is fixed.
 */
export function useFieldErrors(schema: ZodType) {
  const [errors, setErrors] = useState<Errors>({});

  const formProps = {
    noValidate: true,
    onSubmit(e: FormEvent<HTMLFormElement>) {
      const found = check(schema, e.currentTarget);
      setErrors(found);
      const first = Array.from(e.currentTarget.elements).find(
        (el): el is HTMLInputElement => el instanceof HTMLInputElement && !!found[el.name],
      );
      if (!first) return;
      e.preventDefault(); // Also stops the form's action.
      first.focus();
    },
    onBlur(e: FocusEvent<HTMLFormElement>) {
      const { target, relatedTarget, currentTarget } = e;
      // Only when moving to another field: an error appearing while a button or
      // link is being pressed would push it away from the pointer.
      if (!(target instanceof HTMLInputElement) || !target.value) return;
      if (!(relatedTarget instanceof HTMLInputElement)) return;
      const found = check(schema, currentTarget);
      setErrors((shown) => ({ ...shown, [target.name]: found[target.name] }));
    },
    onChange(e: ChangeEvent<HTMLFormElement>) {
      if (!Object.values(errors).some(Boolean)) return;
      const found = check(schema, e.currentTarget);
      setErrors((shown) =>
        Object.fromEntries(Object.keys(shown).map((name) => [name, shown[name] && found[name]])),
      );
    },
  };

  return { errors, hasErrors: Object.values(errors).some(Boolean), formProps };
}
