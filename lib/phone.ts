import type { Customer } from "@/lib/types";

export function phoneDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function findCustomerByPhone(customers: Customer[], phone: string): Customer | undefined {
  const digits = phoneDigits(phone);
  if (digits.length < 10) return undefined;
  const tail = digits.slice(-10);
  return customers.find((customer) => {
    const theirs = phoneDigits(customer.phone);
    return theirs.length >= 10 && (theirs === digits || theirs.endsWith(tail) || tail.endsWith(theirs));
  });
}
