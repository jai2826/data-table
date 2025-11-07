// Define a minimum structure for any object used in these functions
interface IdentifiableObject {
  id: string | number;
  [key: string]: any; // Allows for any other properties (name, key, etc.)
}
// You can make this stronger if you know all your object properties!

export function CompareJumbledArrays(
  arrA: IdentifiableObject[],
  arrB: IdentifiableObject[]
): boolean {
  // Quick initial length check
  if (arrA.length !== arrB.length) {
    return false;
  }

  // 1. Extract IDs from each array into a new Set
  const idsA = new Set(arrA.map((obj: any) => obj.id));
  const idsB = new Set(arrB.map((obj: any) => obj.id));

  // 2. The Set size is the number of unique IDs. They must be the same.
  if (idsA.size !== idsB.size) {
    return false;
  }

  // 3. Check if every ID from Set A exists in Set B (which is fast).
  for (const id of idsA) {
    if (!idsB.has(id)) {
      return false;
    }
  }

  return true; // All unique IDs match!
}

export function addUniqueObjects(
  globalSet: Set<IdentifiableObject>,
  dataArray: IdentifiableObject[]
): Set<IdentifiableObject> {
  // We need a fast way to check which IDs are ALREADY in the Set.
  // 1. Create a Set of existing IDs for quick lookups.
  const existingIds = new Set();

  // Populate the helper Set with IDs from the global Set.
  for (const selectedObject of globalSet) {
    // We assume every object in the globalSet has an 'id' field.
    existingIds.add(selectedObject.id);
  }

  // 2. Iterate through the new data and add only unique items.
  dataArray.forEach((newItem) => {
    const newId = newItem.id;

    // Check if this ID is already present.
    if (!existingIds.has(newId)) {
      // This is a unique object (by ID), so add it to both the:
      // a) global Set of objects
      globalSet.add(newItem);

      // b) helper Set, so subsequent items in the dataArray are also checked
      existingIds.add(newId);
    }
    // If the ID exists, we do nothing (successfully prevented a duplicate!)
  });
  return globalSet;
}

export function removeUniqueObjects(
  globalSet: Set<IdentifiableObject>,
  dataArray: IdentifiableObject[]
): Set<IdentifiableObject> {
  dataArray.forEach((itemToUnselect) => {
    let objectReferenceToDelete = null;
    const targetId = itemToUnselect.id; // Get the ID we need to find

    // 1. Iterate over the Set to find the object that holds the target ID.
    for (const selectedObject of globalSet) {
      if (selectedObject.id === targetId) {
        // Found the original object reference in the Set!
        objectReferenceToDelete = selectedObject;
        break; // Stop searching once we find the match
      }
    }

    // 2. Delete the original object reference (if it was found).
    if (objectReferenceToDelete) {
      globalSet.delete(objectReferenceToDelete);
      // If the ID wasn't found, the delete() method is safely skipped,
      // so no errors are generated. We're tidy that way.
    }
  });
  return globalSet;
}

export function hasById(
  globalSet: Set<IdentifiableObject>,
  dataArray: IdentifiableObject
): boolean {
  const targetId = dataArray.id;

  // Iterate over the Set and check the 'id' property of each stored object.
  for (const selectedObject of globalSet) {
    if (selectedObject.id === targetId) {
      return true; // Match found!
    }
  }

  return false; // No object with that ID was found.
}
export function findObjectDifferenceById(
  array1: IdentifiableObject[],
  array2: IdentifiableObject[]
): IdentifiableObject[] {
  // 1. Create a Set of all IDs present in the second array for fast lookups.
  // This is the key to efficiency!
  const idsToSubtract = new Set(array2.map((obj) => obj.id));

  // 2. Use the filter method on the first array.
  // We only keep the objects whose ID is NOT in our subtraction Set.
  const difference = array1.filter((obj) => {
    return !idsToSubtract.has(obj.id);
  });

  return difference;
}
