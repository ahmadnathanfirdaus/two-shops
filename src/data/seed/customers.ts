import type { Customer } from "../../domain/order.ts";
import type { ShopId } from "../../domain/shop.ts";
import { randomFrom } from "./random.ts";

/** Made up, from many places. First name and family name belong together, so they are not mixed. */
const NAMES = `Amara Okafor|Mateo Fernández|Yuki Tanaka|Priya Raman|Lars Holmgren|Fatima Zahra Idrissi|Tomasz Zieliński|Siti Rahmawati|Noah Brennan|Leilani Kahale
Chiara Lombardi|Kwame Mensah|Ingrid Solberg|Rafael Moreira|Hye-jin Park|Omar Haddad|Zanele Dlamini|Émile Gauthier|Nguyen Thi Lan|Aroha Ngata
Dmitri Volkov|Ayşe Yıldız|Sanjay Kulkarni|Maeve Gallagher|Javier Quispe|Mei-Ling Chen|Bogdan Ionescu|Nadia Rahimi|Oluwaseun Adeyemi|Katarína Novotná
Tariq Aziz|Hanna Virtanen|Diego Castañeda|Rukhsana Begum|Pieter van Dijk|Thandiwe Moyo|Sofia Papadaki|Ravi Wickramasinghe|Eilidh Mackay|Jamal Whitfield
Anneliese Bauer|Carlos Menjívar|Farah Siddiqui|Ivana Horvat|Kofi Asante|Luca Bianchi|Marisol Vega|Naveen Reddy|Oksana Shevchenko|Pedro Almeida
Aigerim Sadykova|Beatriz Carvalho|Cormac Doyle|Dewi Lestari|Elena Marković|Finn Albers|Grace Wanjiru|Haruto Sato|Isabelle Fournier|João Teixeira
Kirra Bennett|Lerato Khumalo|Mohammed Al-Amin|Nora Lindqvist|Pavel Dvořák|Quentin Marchand|Roza Petrosyan|Samuel Osei|Tala Reyes|Usman Bello
Valentina Ruiz|Wiremu Parata|Xochitl Ramírez|Yara Nassar|Zoltán Kovács|Agnieszka Wójcik|Babak Karimi|Catalina Rojas|Daniel Abebe|Esra Demir
Gita Shrestha|Henrik Dahl|Imani Njoroge|Jonas Weber|Kiet Pham|Liam O'Connor|Mina Yoon|Nikhil Bose|Olga Smirnova|Paola Conti
Rania Khoury|Stefan Popescu|Tuan Le|Umi Kurniawan|Vikram Chauhan|Wanda Kowalczyk|Yusuf Kaya|Zainab Suleiman|Arjun Nair|Brigid Walsh
Clara Jensen|Darius Kazlauskas|Efua Boateng|Goran Petrović|Hassan Jaber|Ines Duarte|Jakub Marek|Kamala Perera|Lucía Herrera|Malik Johnson`.split(/[|\n]/);
const COMPANIES = ["The Tide Table", "Corner House Bakery", "Studio Nine", "Harbour View Hotel", "Millbank School", "Old Customs House", "Fennel & Rye", "Quayside Dental", "Lantern Books", "Northgate Library"];
const STREETS = ["Chandler Street", "Ropewalk", "Mill Lane", "Lighthouse Road", "Orchard Rise", "Bell Yard", "Quarry Hill", "Station Approach", "Weavers Court", "Pier Terrace", "Saltmarsh Way", "Foundry Row", "Beacon Hill", "Tanner's Close", "Ferry Lane", "Kiln Street"];
/** The van gets to the first three. */
export const NEAR = ["Easthaven", "Millbrook", "Saltby"] as const;
export const FAR = ["Ashcombe", "Stoneford", "Whitmere", "Kingsholt", "Netherfield", "Brackwater"] as const;

const WALK_IN: Customer = { id: "walk-in", name: "Walk-in customer", email: "", phone: "", address: "", town: "" };
export const walkIn = (): Customer => WALK_IN;

const mailbox = (name: string): string => name.normalize("NFD").replace(/[^A-Za-z -]/g, "").trim().toLowerCase().replace(/[ -]+/g, ".");

/** The people of a shop. Some of them go to both. */
export const makeCustomers = (shop: ShopId): Customer[] => {
  const random = randomFrom(`customers ${shop}`);
  return [...NAMES, ...COMPANIES].map((name, i): Customer => ({
    id: `c${i + 1}`, name, email: `${mailbox(name)}@example.com`, phone: `555 01${String(random.between(10, 99))}`,
    address: `${random.between(1, 120)} ${random.pick(STREETS)}`, town: random.chance(0.62) ? random.pick(NEAR) : random.pick(FAR),
  }));
};
export const isNear = (town: string): boolean => (NEAR as readonly string[]).includes(town);
