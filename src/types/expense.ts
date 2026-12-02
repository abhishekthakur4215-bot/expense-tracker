
export type Category =
  | "Food"
  | "Travel"
  | "Shopping"
  | "Bills"
  | "Health"
  | "Education"
  | "Other";

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: Category;
  date: string;
}
