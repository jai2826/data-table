# Advanced PrimeReact Paginated DataTable

This is a standalone React component that implements an advanced selection system for a paginated PrimeReact `DataTable`.

Its primary purpose is to manage a complex selection state that persists across paginated data, allowing for both manual row-by-row selection and "virtual" bulk selection (e.g., "Select the first 500 rows") without needing to fetch all 500 rows into memory.

## 🚀 Key Features

- **Paginated Data:** Fetches and displays data from a live API (`api.artic.edu`) one page at a time.
- **Virtual Bulk Selection:** Allows the user to select the "first N" items (e.g., 500) from the _entire_ dataset by typing a number.
- **Persistent Manual Selection:** Remembers individual row selections even when the user paginates to a new page and back.
- **Hybrid Selection Model:** This is the core feature. A user can "Select 500" items, then navigate to page 3, uncheck an item, and navigate to page 50, check an item. The component will correctly calculate the total (e.g., 500 - 1 + 1 = 500).
- **Accurate Total Count:** The "Selected" count always reflects the true number of items selected based on the bulk rule and any manual exceptions.
- **Custom UI:** Includes a custom header for the selection column and a custom-template paginator.

## 🧠 How It Works: The "Exception List" Model

The component's logic is _not_ based on storing a single, massive array of selected items. Instead, it uses three "pillars" of state to derive the selection:

1.  **`bulkSelectLimit` (The Rule):** A number that defines the "Select first N" rule. (e.g., `500`)
2.  **`manualAdditions` (Exception List 1):** A `Set` of item IDs that the user manually checked, which are _outside_ the bulk limit (e.g., item #510, #525).
3.  **`manualRemovals` (Exception List 2):** A `Set` of item IDs that the user manually _unchecked_, which were _inside_ the bulk limit (e.g., item #32, #101).

The final "Total Selected" count is always a calculation, not a state:

`Total Selected = bulkSelectLimit + manualAdditions.size - manualRemovals.size`

All event handlers (`onSelectionChange`, `onHandleClick`, etc.) and the `useEffect` hook are designed to correctly add or remove IDs from these two "exception" lists.

## 🛠️ Tech Stack

- **React** (with Hooks)
- **TypeScript**
- **PrimeReact** (for `DataTable`, `Column`, `Paginator`, `Button`, etc.)
- **Axios** (for data fetching)
- **Lucide-react** (for icons)

## ⚙️ How to Use

1.  **Install dependencies:**

    ```bash
    npm install react primereact primeicons axios lucide-react
    ```

2.  **Add CSS:**
    This component imports a custom stylesheet. Make sure `../stylesheets/DataTable.css` and the `cn` utility (`../lib/cn`) are available at the correct paths.

3.  **Import and use the component:**

    ```jsx
    import MyDataTable from "./MyDataTable";

    function App() {
      return (
        <div>
          <h1>My Artworks</h1>
          <MyDataTable />
        </div>
      );
    }
    ```

    ## 🚀 Live Demo

You can find a live, deployed version of this component here:

**[https://meek-stardust-63febc.netlify.app/](https://meek-stardust-63febc.netlify.app/)**
