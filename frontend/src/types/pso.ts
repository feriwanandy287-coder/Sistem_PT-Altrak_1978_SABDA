

/**
 * Standard data model for PSO documents
 */
export interface PSODocument {
  id: number;
  pso_no: string;
  pso_date: string;
  po_no: string;
  customer_name: string;
  top: number;
  discount: number;
  currency: string;
  amount: number;
  days: number;
  remark: string;
  is_verified: boolean;
}
