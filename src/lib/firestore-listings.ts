import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { firestore } from "@/lib/firebase";
import type { Listing } from "@/lib/types";

const listingsCollection = collection(firestore, "listings");

export function subscribeToListings(onData: (listings: Listing[]) => void, onError: () => void) {
  const listingsQuery = query(listingsCollection, orderBy("createdAt", "desc"));

  return onSnapshot(
    listingsQuery,
    (snapshot) => {
      const listings = snapshot.docs.map((doc) => {
        const data = doc.data() as Omit<Listing, "id">;
        return {
          id: doc.id,
          ...data,
        };
      });

      onData(listings);
    },
    () => {
      onError();
    },
  );
}

export async function saveListing(listing: Omit<Listing, "id">) {
  await addDoc(listingsCollection, {
    ...listing,
    createdAt: serverTimestamp(),
  });
}
