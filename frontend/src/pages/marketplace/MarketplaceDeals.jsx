import {
  useEffect,
  useState,
} from "react";

import {
  getMarketplaceDeals,
} from "../../services/marketplace.service";

export default function MarketplaceDeals({
  role = "recycler",
}) {
  const [
    deals,
    setDeals,
  ] = useState([]);

  const [
    loading,
    setLoading,
  ] = useState(true);

  useEffect(() => {
    async function loadDeals() {
      try {
        const result =
          await getMarketplaceDeals(
            role,
          );

        setDeals(result);
      } finally {
        setLoading(false);
      }
    }

    loadDeals();
  }, [role]);

  if (loading) {
    return (
      <div className="p-8">
        Loading deals...
      </div>
    );
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">
        Deal history
      </h1>

      <div className="mt-6 space-y-3">
        {deals.map((deal) => (
          <div
            key={deal.id}
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <p className="font-semibold">
              {deal.dealType}
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Status:{" "}
              {deal.status}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}