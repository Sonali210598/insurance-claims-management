import { useEffect, useState } from "react";
import DynamicForm from "../components/DynamicForm";
import API from "../services/api";


export default function ClaimFormPage({ formId, token }) {
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const fetchForm = async () => {
        try {
          const response = await API.get(`/forms/${formId}`);
      
          setForm(response.data.form);
      
        } catch (error) {
          setMessage(
            error.response?.data?.message || error.message || "Unable to load form"
          );
        } finally {
          setLoading(false);
        }
      };

    fetchForm();
  }, [formId, token]);

  const handleSubmit = async (values) => {
    try {
      const response = await API.post(
        `/forms/${formId}/validate`,
        { values }
      );
  
      const data = response.data;
  
      setMessage("Form validation successful!");
      console.log("Validated values:", data.values);
  
    } catch (error) {
      const errors = error.response?.data?.errors;
  
      throw new Error(
        errors?.join(", ") ||
        error.response?.data?.message ||
        error.message ||
        "Form validation failed"
      );
    }
  };

  if (loading) return <p>Loading form...</p>;
  if (message && !form) return <p>{message}</p>;
  if (!form) return null;

  return (
    <div className="claim-form-page">
      <DynamicForm form={form} onSubmit={handleSubmit} />

      {message && <p>{message}</p>}
    </div>
  );
}