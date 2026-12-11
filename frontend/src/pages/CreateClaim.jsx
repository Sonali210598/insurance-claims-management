
import { useEffect, useState } from "react";
import API from "../services/api";
import "./Management.css";

export default function CreateClaim() {
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState("");
  const [claim, setClaim] = useState(null);
  const [claimData, setClaimData] = useState({
    requestedAmount: "",
    accident: "",
    accidentDate: "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const response = await API.get("/products");
      setProducts(response.data.products || []);
    } catch (error) {
      setMessage(error.response?.data?.message || "Products load failed");
    }
  };

  const createDraft = async () => {
    if (!selectedProduct) {
      setMessage("Please select an insurance product");
      return;
    }

    try {
      setLoading(true);
      const response = await API.post("/claims", {
        productId: selectedProduct,
      });

      const createdClaim = response.data.claim || response.data.data;
      setClaim(createdClaim);
      setMessage("Claim draft created successfully");
    } catch (error) {
      setMessage(error.response?.data?.message || "Claim creation failed");
    } finally {
      setLoading(false);
    }
  };

  const submitClaim = async () => {
    if (!claim?._id) return;

    try {
      setLoading(true);

      await API.post(`/claims/${claim._id}/submit`, {
        claimData: {
          requestedAmount: Number(claimData.requestedAmount),
          accident: claimData.accident,
          accidentDate: claimData.accidentDate,
        },
      });

      setMessage("Claim submitted successfully!");
      setClaim(null);
      setClaimData({
        requestedAmount: "",
        accident: "",
        accidentDate: "",
      });
      setSelectedProduct("");
    } catch (error) {
      setMessage(error.response?.data?.message || "Claim submission failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="management-page">
      <div className="page-header">
        <div>
          <h1>Create Insurance Claim</h1>
          <p>Submit a new insurance claim</p>
        </div>
      </div>

      {message && <p>{message}</p>}

      {!claim ? (
        <div className="form-card">
          <label>Insurance Product</label>
          <select
            value={selectedProduct}
            onChange={(e) => setSelectedProduct(e.target.value)}
          >
            <option value="">Select Product</option>
            {products.map((product) => (
              <option key={product._id} value={product._id}>
                {product.name}
              </option>
            ))}
          </select>

          <button onClick={createDraft} disabled={loading}>
            {loading ? "Creating..." : "Create Claim Draft"}
          </button>
        </div>
      ) : (
        <div className="form-card">
          <h2>Claim Details</h2>

          <label>Requested Amount</label>
          <input
            type="number"
            min="1"
            value={claimData.requestedAmount}
            onChange={(e) =>
              setClaimData({ ...claimData, requestedAmount: e.target.value })
            }
          />

          <label>Accident</label>
          <select
            value={claimData.accident}
            onChange={(e) =>
              setClaimData({ ...claimData, accident: e.target.value })
            }
          >
            <option value="">Select</option>
            <option value="Yes">Yes</option>
            <option value="No">No</option>
          </select>

          {claimData.accident === "Yes" && (
            <>
              <label>Accident Date</label>
              <input
                type="date"
                value={claimData.accidentDate}
                onChange={(e) =>
                  setClaimData({
                    ...claimData,
                    accidentDate: e.target.value,
                  })
                }
              />
            </>
          )}

          <button
            onClick={submitClaim}
            disabled={loading || !claimData.requestedAmount || Number(claimData.requestedAmount) <= 0}
          >
            {loading ? "Submitting..." : "Submit Claim"}
          </button>
        </div>
      )}
    </div>
  );
}
