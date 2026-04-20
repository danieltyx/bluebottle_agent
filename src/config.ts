export type OrderItem = {
  name: string;
  modifiers?: string;
  quantity?: number;
};

export type OrderConfig = {
  /** DoorDash store URL — find a specific Blue Bottle location near your address. */
  storeUrl: string;
  items: OrderItem[];
  /** Dollar amount, e.g. 3. Pass 0 to skip tip selection. */
  tip: number;
  /** Human-readable label for the saved delivery address in your DoorDash account. */
  addressLabel?: string;
  /** Free-form instructions for the courier. */
  deliveryInstructions?: string;
};

/**
 * Example order. Swap the storeUrl for the Blue Bottle location that delivers
 * to your address — easiest way is to open doordash.com, search Blue Bottle,
 * pick the store, and copy the URL.
 */
export const defaultOrder: OrderConfig = {
  storeUrl: "https://www.doordash.com/business/blue-bottle-coffee-156787",
  items: [
    {
      name: "New Orleans Iced Coffee",
      modifiers: "16 oz, oat milk",
      quantity: 1,
    },
  ],
  tip: 3,
  addressLabel: "Home",
};
