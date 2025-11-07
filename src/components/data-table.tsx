import axios from "axios";
import { ChevronDown } from "lucide-react";
import { Button } from "primereact/button";
import { Checkbox } from "primereact/checkbox";
import { Column } from "primereact/column";
import { DataTable } from "primereact/datatable";
import { InputText } from "primereact/inputtext";
import { OverlayPanel } from "primereact/overlaypanel";
import { Paginator } from "primereact/paginator";
import { ProgressSpinner } from "primereact/progressspinner";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "../lib/cn";
import "../stylesheets/DataTable.css";

interface IdentifiableObject {
  id: string | number;
  [key: string]: any;
}

const MyDataTable = () => {
  const op = useRef<any>(null);
  const [data, setData] = useState<IdentifiableObject[]>([]);
  const [paginationData, setPaginationData] = useState<any>();
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(12);
  const [isLoading, setIsLoading] = useState(false);
  const [rowValue, setRowValue] = useState<number>(); // For the input

  // --- STATE LOGIC ---
  // 1. The Bulk Limit for storing how many rows are globally selected
  const [bulkSelectLimit, setBulkSelectLimit] = useState(0);
  // 2. The Exception Lists
  //   - manualAdditions: IDs manually added beyond the bulk limit
  const [manualAdditions, setManualAdditions] = useState(
    new Set<string | number>()
  );
  //  - manualRemovals: IDs manually removed within the bulk limit
  const [manualRemovals, setManualRemovals] = useState(
    new Set<string | number>()
  );

  // --- Storing local state for teh page ---
  const [selectedRows, setSelectedRows] = useState<IdentifiableObject[]>([]);
  const [checked, setChecked] = useState(false);

  // --- DATA FETCHING ---
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await axios.get(
        `https://api.artic.edu/api/v1/artworks`,
        {
          params: { page: currentPage, limit: pageSize },
        }
      );
      setPaginationData(response.data.pagination);
      setData(response.data.data);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, pageSize]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // --- PAGINATION ---
  const onPageChange = (event: any) => {
    setCurrentPage(event.page + 1);
  };
  const customTemplate = {
    layout: "CustomReport PrevPageLink PageLinks NextPageLink",
    PrevPageLink: (options: any) => NavButton(options, "Previous"),
    NextPageLink: (options: any) => NavButton(options, "Next"),
  };

  // --- Select N number of rows ---
  // This is a "hard reset" that sets the new bulk rule.
  const onHandleSelect = useCallback(() => {
    op.current?.hide();
    const newLimit = rowValue || 0;

    setBulkSelectLimit(newLimit);

    // Remove all previous exceptions
    setManualAdditions(new Set());
    setManualRemovals(new Set());
  }, [op, rowValue]);
  // --- useEffect for Page Sync ---
  useEffect(() => {
    const newSelectedOnPage: IdentifiableObject[] = [];

    data.forEach((item, index) => {
      // Check exceptions
      if (manualAdditions.has(item.id)) {
        newSelectedOnPage.push(item);
        return;
      }
      if (manualRemovals.has(item.id)) {
        return;
      }

      // Not check the bulk limit
      const globalIndex = (currentPage - 1) * pageSize + index;
      if (globalIndex < bulkSelectLimit) {
        newSelectedOnPage.push(item); // Covered by the bulk rule
      }
    });

    // Sync the local state
    setSelectedRows(newSelectedOnPage);
    setChecked(data.length > 0 && newSelectedOnPage.length === data.length);
  }, [currentPage, data, bulkSelectLimit, manualAdditions, manualRemovals]);

  // --- Header Checkbox Click ---
  const onHandleClick = useCallback(() => {
    const newAdditions = new Set(manualAdditions);
    const newRemovals = new Set(manualRemovals);
    const actionIsToCheck = !checked;

    data.forEach((item, index) => {
      const globalIndex = (currentPage - 1) * pageSize + index;
      const isCoveredByBulk = globalIndex < bulkSelectLimit;

      if (actionIsToCheck) {
        // Remove from removal list or add to addition list according to bulk rule
        if (isCoveredByBulk) {
          newRemovals.delete(item.id);
        } else {
          newAdditions.add(item.id);
        }
      } else {
        // Add to removal list or remove from addition list according to bulk rule
        if (isCoveredByBulk) {
          newRemovals.add(item.id);
        } else {
          newAdditions.delete(item.id);
        }
      }
    });

    // Set the new exception states
    setManualAdditions(newAdditions);
    setManualRemovals(newRemovals);

    // Update local states
    setChecked(actionIsToCheck);
    setSelectedRows(actionIsToCheck ? data : []);
  }, [
    checked,
    data,
    currentPage,
    pageSize,
    bulkSelectLimit,
    manualAdditions,
    manualRemovals,
  ]);

  // --- This Manages Single Row Checkbox Click ---
  const onSelectionChange = useCallback(
    (e: any) => {
      // The new selection on this page
      const newSelectedOnPage = e.value as IdentifiableObject[];
      const newSelectedOnPageIds = new Set(
        newSelectedOnPage.map((row) => row.id)
      );

      // Create new copies of the exception sets
      const newAdditions = new Set(manualAdditions);
      const newRemovals = new Set(manualRemovals);

      // Process each item on this page
      data.forEach((item, index) => {
        const globalIndex = (currentPage - 1) * pageSize + index;
        const isCoveredByBulk = globalIndex < bulkSelectLimit;

        // Is this item is selected or not now
        const isNowSelected = newSelectedOnPageIds.has(item.id);

        // Update exception lists accordingly
        if (isCoveredByBulk) {
          if (isNowSelected) {
            newRemovals.delete(item.id);
          } else {
            newRemovals.add(item.id);
          }
        } else {
          if (isNowSelected) {
            newAdditions.add(item.id);
          } else {
            newAdditions.delete(item.id);
          }
        }
      });

      // Set the new exception states
      setManualAdditions(newAdditions);
      setManualRemovals(newRemovals);

      // Sync local states
      setSelectedRows(newSelectedOnPage);

      // Also update the header checkbox state
      setChecked(data.length > 0 && newSelectedOnPage.length === data.length);
    },
    [
      data,
      currentPage,
      pageSize,
      bulkSelectLimit,
      manualAdditions,
      manualRemovals,
    ]
  );
  // --- Custom MultiSelectHeader ---
  const MultiSelectHeader = useCallback(() => {
    return (
      <div className="flex items-center gap-2">
        <div className="p-checkbox p-component p-header-checkbox">
          <div
            className="p-checkbox-box"
            role="checkbox"
            aria-checked={checked}
          >
            <Checkbox onClick={onHandleClick} checked={checked} readOnly />
          </div>
        </div>
        <Button unstyled onClick={(e) => op.current?.toggle(e)}>
          <ChevronDown size={25} className="text-gray-400" />
        </Button>
        <OverlayPanel ref={op} className="p-0">
          <div>
            <h1 className="text-lg p-2 text-black font-medium">
              Select Multiple Rows
            </h1>
            <p className="px-2 ">
              Enter number of rows to select across all pages
            </p>
            <span className="flex gap-2 p-2">
              <InputText
                className="w-60"
                type="number"
                min={0}
                value={rowValue === null ? "" : String(rowValue)}
                onChange={(e) => {
                  setRowValue(Number(e.target.value));
                }}
              />
              <Button
                onClick={onHandleSelect}
                disabled={!rowValue}
                className={cn("opacity-100")}
              >
                Select
              </Button>
            </span>
          </div>
        </OverlayPanel>
      </div>
    );
  }, [checked, onHandleClick, rowValue]);

  // Calculate the total count of bulk selected rows
  const totalSelected = (() => {
    const totalRecords = paginationData?.total ?? Infinity;
    const raw = bulkSelectLimit + manualAdditions.size - manualRemovals.size;
    return Math.max(0, Math.min(raw, totalRecords));
  })();

  // For paginator display
  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(
    currentPage * pageSize,
    paginationData?.total ?? currentPage * pageSize
  );

  return (
    <main className="p-4">
      {
        <span className="text-gray-600 m-2 ">
          Selected:{" "}
          <span className="text-[#2563eb] font-bold">{totalSelected}</span> rows
        </span>
      }
      <div className="rounded-xl overflow-hidden ">
        <DataTable
          dataKey={"id"}
          className="overflow-hidden"
          value={data}
          showSelectAll={false}
          stripedRows
          tableStyle={{ minWidth: "50rem" }}
          rows={pageSize}
          loading={isLoading}
          loadingIcon={<ProgressSpinner />}
          selectionMode={"checkbox"}
          selection={selectedRows}
          onSelectionChange={onSelectionChange}
        >
          <Column
            selectionMode="multiple"
            headerStyle={{ width: "2rem" }}
            header={MultiSelectHeader}
          ></Column>

          <Column field="title" header="TITLE"></Column>
          <Column
            className="w-fit text-nowrap"
            headerStyle={{ width: "fit-content", textWrap: "nowrap" }}
            field="place_of_origin"
            header="PLACE OF ORIGIN"
          ></Column>
          <Column
            className="w-fit text-nowrap"
            headerStyle={{ width: "fit-content", textWrap: "nowrap" }}
            field="artist_title"
            header="ARTIST"
          ></Column>
          <Column field="inscriptions" header="INSCRIPTIONS"></Column>
          <Column
            field="date_start"
            headerStyle={{ width: "fit-content", textWrap: "nowrap" }}
            header="START DATE"
          ></Column>
          <Column
            field="date_end"
            headerStyle={{ width: "fit-content", textWrap: "nowrap" }}
            header="END DATE"
          ></Column>
        </DataTable>
        {paginationData && (
          <Paginator
            template={customTemplate}
            first={(currentPage - 1) * pageSize}
            rows={pageSize}
            totalRecords={paginationData.total}
            onPageChange={onPageChange}
            className="p-paginator-tailwind-custom "
            leftContent={
              <span className="mx-3">
                Showing <b className="text-black">{start}</b> to{" "}
                <b className="text-black">{end}</b> of{" "}
                <b className="text-black">{paginationData.total}</b> entries
              </span>
            }
          />
        )}
      </div>
    </main>
  );
};

export default MyDataTable;

const NavButton = (options: any, label: string) => {
  return (
    <button
      type="button"
      className={`mx-2
        px-4 py-2 text-sm border border-gray-300 rounded-md 
        transition-colors duration-150
        ${
          options.disabled
            ? "bg-gray-100 text-gray-400 cursor-not-allowed"
            : "bg-white text-gray-700 hover:bg-gray-100"
        }
        ${label === "Previous" ? "rounded-r-none" : "rounded-l-none"}
      `}
      onClick={options.onClick}
      disabled={options.disabled}
    >
      {label}
    </button>
  );
};
