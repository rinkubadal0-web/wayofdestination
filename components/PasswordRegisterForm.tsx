import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import * as z from "zod";
import {
  Form,
  FormControl,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
  useForm,
} from "./Form";
import { Input } from "./Input";
import { Button } from "./Button";
import { Spinner } from "./Spinner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./Select";
import { useAuth } from "../helpers/useAuth";
import {
  schema,
  postRegister,
} from "../endpoints/auth/register_with_password_POST.schema";
import { useCarTypesList } from "../helpers/useCarTypesList";
import styles from "./PasswordRegisterForm.module.css";

export type RegisterFormData = z.infer<typeof schema>;

interface PasswordRegisterFormProps {
  className?: string;
  defaultValues?: Partial<RegisterFormData>;
}

export const PasswordRegisterForm: React.FC<PasswordRegisterFormProps> = ({
  className,
  defaultValues,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { onLogin } = useAuth();
  const navigate = useNavigate();
  const { data: carTypes, isFetching: carTypesLoading } = useCarTypesList();

  const form = useForm({
    schema,
    defaultValues: defaultValues || {
      email: "",
      password: "",
      displayName: "",
      phone: "",
      carNumber: "",
      carBrandName: "",
      carModelName: "",
      carTypeId: undefined,
    },
  });

  const handleSubmit = async (data: z.infer<typeof schema>) => {
    setError(null);
    setIsLoading(true);

    try {
      const result = await postRegister(data);
      console.log("Registration successful for:", data.email);
      onLogin(result.user);
      navigate("/");
    } catch (err) {
      console.error("Registration error:", err);

      if (err instanceof Error) {
        const errorMessage = err.message;

        if (errorMessage.includes("Email already in use")) {
          setError(
            "This email is already registered. Please try logging in instead."
          );
        } else if (errorMessage.toLowerCase().includes("display name")) {
          setError("Please provide a valid display name that isn't empty.");
        } else if (
          errorMessage.includes("display") ||
          errorMessage.includes("name")
        ) {
          setError("Please check your display name: " + errorMessage);
        } else {
          setError(errorMessage || "Registration failed. Please try again.");
        }
      } else {
        console.log("Unknown error type:", err);
        setError("Registration failed. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Form {...form}>
      {error && <div className={styles.errorMessage}>{error}</div>}
      <form
        onSubmit={form.handleSubmit((data) =>
          handleSubmit(data as z.infer<typeof schema>)
        )}
        className={`${styles.form} ${className || ""}`}
      >
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Personal Information</h3>

          <FormItem name="displayName">
            <FormLabel>Display Name</FormLabel>
            <FormControl>
              <Input
                id="register-display-name"
                placeholder="Your Name"
                value={form.values.displayName || ""}
                onChange={(e) =>
                  form.setValues((prev: any) => ({
                    ...prev,
                    displayName: e.target.value,
                  }))
                }
              />
            </FormControl>
            <FormMessage />
          </FormItem>

          <FormItem name="email">
            <FormLabel>Email</FormLabel>
            <FormControl>
              <Input
                placeholder="your@email.com"
                value={form.values.email || ""}
                onChange={(e) =>
                  form.setValues((prev: any) => ({
                    ...prev,
                    email: e.target.value,
                  }))
                }
              />
            </FormControl>
            <FormMessage />
          </FormItem>

          <FormItem name="phone">
            <FormLabel>Phone Number</FormLabel>
            <FormControl>
              <Input
                placeholder="1234567890"
                value={form.values.phone || ""}
                onChange={(e) =>
                  form.setValues((prev: any) => ({
                    ...prev,
                    phone: e.target.value,
                  }))
                }
              />
            </FormControl>
            <FormMessage />
          </FormItem>

          <FormItem name="password">
            <FormLabel>Password</FormLabel>
            <FormControl>
              <Input
                type="password"
                placeholder="••••••••"
                value={form.values.password || ""}
                onChange={(e) =>
                  form.setValues((prev: any) => ({
                    ...prev,
                    password: e.target.value,
                  }))
                }
              />
            </FormControl>
            <FormDescription>At least 8 characters</FormDescription>
            <FormMessage />
          </FormItem>
        </div>

        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Vehicle Information</h3>

          <FormItem name="carNumber">
            <FormLabel>Car Registration Number</FormLabel>
            <FormControl>
              <Input
                placeholder="e.g., MH12AB1234"
                value={form.values.carNumber || ""}
                onChange={(e) =>
                  form.setValues((prev: any) => ({
                    ...prev,
                    carNumber: e.target.value,
                  }))
                }
              />
            </FormControl>
            <FormMessage />
          </FormItem>

          <FormItem name="carBrandName">
            <FormLabel>Car Brand</FormLabel>
            <FormControl>
              <Input
                placeholder="e.g., Toyota, Honda, Maruti"
                value={form.values.carBrandName || ""}
                onChange={(e) =>
                  form.setValues((prev: any) => ({
                    ...prev,
                    carBrandName: e.target.value,
                  }))
                }
              />
            </FormControl>
            <FormMessage />
          </FormItem>

          <FormItem name="carModelName">
            <FormLabel>Car Model</FormLabel>
            <FormControl>
              <Input
                placeholder="e.g., Innova, City, Swift"
                value={form.values.carModelName || ""}
                onChange={(e) =>
                  form.setValues((prev: any) => ({
                    ...prev,
                    carModelName: e.target.value,
                  }))
                }
              />
            </FormControl>
            <FormMessage />
          </FormItem>

          <FormItem name="carTypeId">
            <FormLabel>Car Type</FormLabel>
            <FormControl>
              <Select
                value={
                  form.values.carTypeId
                    ? String(form.values.carTypeId)
                    : "__empty"
                }
                onValueChange={(value) => {
                  const numValue =
                    value === "__empty" ? undefined : parseInt(value, 10);
                  form.setValues((prev: any) => ({
                    ...prev,
                    carTypeId: numValue,
                  }));
                }}
                disabled={carTypesLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select car type" />
                </SelectTrigger>
                <SelectContent>
                  {carTypesLoading ? (
                    <SelectItem value="__loading" disabled>
                      Loading...
                    </SelectItem>
                  ) : (
                    <>
                      <SelectItem value="__empty">Select car type</SelectItem>
                      {carTypes?.map((carType) => (
                        <SelectItem
                          key={carType.id}
                          value={String(carType.id)}
                        >
                          {carType.name}
                        </SelectItem>
                      ))}
                    </>
                  )}
                </SelectContent>
              </Select>
            </FormControl>
            <FormMessage />
          </FormItem>
        </div>

        <Button
          type="submit"
          disabled={isLoading}
          className={styles.submitButton}
        >
          {isLoading ? (
            <>
              <Spinner size="sm" /> Creating Account...
            </>
          ) : (
            "Create Account"
          )}
        </Button>
      </form>
    </Form>
  );
};