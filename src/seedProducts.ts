import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./firebase";

const BASE =
  "https://raw.githubusercontent.com/priyangshu507/Aquanox/main/src/assets/images/";

const CATEGORIES = [
  {
    key: "purifiers",
    label: "Copper RO Purifier",
    prefix: "PUR",
    price: 9499,
    wholesale: 6500,
    moq: 3,
    img: `${BASE}purifier_copper_black_1798270915933.jpg`,
  },
  {
    key: "commercial",
    label: "Commercial RO System",
    prefix: "COM",
    price: 24999,
    wholesale: 18500,
    moq: 2,
    img: `${BASE}purifier_commercial_ro_1798270916091.jpg`,
  },
  {
    key: "dispensers",
    label: "Tabletop Water Dispenser",
    prefix: "DSP",
    price: 6999,
    wholesale: 4600,
    moq: 3,
    img: `${BASE}dispenser_tabletop_white_1798270915917.jpg`,
  },
  {
    key: "pumps",
    label: "Domestic Booster Pump",
    prefix: "PMP",
    price: 1699,
    wholesale: 1050,
    moq: 10,
    img: `${BASE}pump_booster_domestic_1798270917136.jpg`,
  },
  {
    key: "filters",
    label: "RO Membrane Filter",
    prefix: "FLT",
    price: 999,
    wholesale: 620,
    moq: 15,
    img: `${BASE}filter_ro_membrane_blue_1798270915915.jpg`,
  },
  {
    key: "spares",
    label: "TDS & UV Spare Kit",
    prefix: "SPR",
    price: 599,
    wholesale: 340,
    moq: 20,
    img: `${BASE}spare_tds_uv_kit_1798270917400.jpg`,
  },
];

export async function seedAquanoxProducts() {
  let count = 0;

  for (const cat of CATEGORIES) {
    for (let i = 1; i <= 9; i++) {
      const sku = `${cat.prefix}-${String(i).padStart(3, "0")}`;
      await setDoc(doc(db, "products", sku), {
        name: `Aquanox ${cat.label} V${i}`,
        sku,
        category: cat.key,
        price: cat.price + i * 150,
        wholesalePrice: cat.wholesale + i * 100,
        minBulkQty: cat.moq,
        stock: 50,
        isActive: true,
        imageUrl: cat.img,
        createdAt: serverTimestamp(),
      });
      count++;
    }
  }

  return count;
}
