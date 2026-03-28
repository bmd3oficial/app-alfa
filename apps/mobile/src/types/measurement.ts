export interface Measurement {
  id: number;
  client: string;
  contract_date: string;
  time: string;
  ticket: string;
  net_weight: string;
  final_disposition: string;
  amount_to_pay: string;
  aliquot: string;
  iss: string;
  ir: string;
  driver: string;
  driver_id: number;
  plate: string;
  status: string;
  contract_info: string | null;
  created_at: string;
}
