// Synthetic contract cases for tests only. This is not a captured/live K-Ruoka response.
export const productRow = (overrides = {}) => ({ product: {
  id: "test-cola", ean: "0012345678901", localizedName: { finnish: "Testikola", english: "Test cola" },
  images: [{ url: "https://images.example.invalid/cola.jpg" }], brand: { name: "Test brand" },
  mobilescan: { pricing: { normal: { price: 2.5, unitPrice: 5, unit: "l", componentPrice: 0.2 },
    discount: { price: 2, unitPrice: 4, unit: "l", discountPercentage: 20, discountType: "Plussa", endDate: "2099-12-31" } } },
  productAttributes: { measurements: "0.5 l", origin: { finnish: "Suomi", english: "Finland" } },
  availability: { online: false, store: true }, category: { finnish: "Juomat", english: "Drinks" }, store: { id: "N106" }, ...overrides,
} });
