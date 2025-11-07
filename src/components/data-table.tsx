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
import {
  addUniqueObjects,
  CompareJumbledArrays,
  findObjectDifferenceById,
  hasById,
  removeUniqueObjects,
} from "../lib/utils";

interface IdentifiableObject {
  id: string | number;
  [key: string]: any; // Allows other properties
}

let globalSelectedData = new Set<IdentifiableObject>();
const MyDataTable = () => {
  const op = useRef<any>(null);
  const [data, setData] = useState<IdentifiableObject[]>([]);
  const [paginationData, setPaginationData] = useState<any>();
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(12);
  const [isLoading, setIsLoading] = useState(false);
  // To Track the selected rows on the current page
  const [selectedRows, setSelectedRows] = useState<IdentifiableObject[]>([]);
  // This is for multiselect checkbox
  const [checked, setChecked] = useState(false);
  // This is for handle the state number of row to be selected on input
  const [rowValue, setRowValue] = useState<number>();
  // This is for the global limit on the number of selected rows
  const [globalSelectLimit, setGlobalSelectLimit] = useState<number>(0);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await axios.get(
        `https://api.artic.edu/api/v1/artworks`,
        {
          params: {
            page: currentPage,
            limit: pageSize,
          },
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

  const onPageChange = (event: any) => {
    setCurrentPage(event.page + 1);
  };

  const customTemplate = {
    layout: "CustomReport PrevPageLink PageLinks NextPageLink",
    PrevPageLink: (options: any) => NavButton(options, "Previous"),
    NextPageLink: (options: any) => NavButton(options, "Next"),
  };

  const onHandleClick = () => {
    if (!checked) {
      setChecked(true);
      // setGlobalSelectLimit((prev) => prev + 12);
      setSelectedRows(data);
      addUniqueObjects(globalSelectedData, data);
    } else {
      setChecked(false);
      removeUniqueObjects(globalSelectedData, selectedRows);
      setSelectedRows([]);
      // setGlobalSelectLimit((prev) => prev - 12);
    }
  };

  const onHandleSelect = () => {
    op.current?.hide();
  };
  const MultiSelectHeader = () => {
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
  };

  useEffect(() => {
    // Calculate the change in global selection limit
    const change = globalSelectedData.size - (currentPage - 1) * 12;
    const changedPages = data.slice(0, change);
    // This will check if I previously traversed the page and the rows are selected or not.
    const tempRows = data.filter((item) => {
      return hasById(globalSelectedData, item);
    });
    // Compare arrays to set checked state
    if (change >= 12) {
      setChecked(true);
      setSelectedRows(data);
      addUniqueObjects(globalSelectedData, data);
    } else if (change > 0) {
      setChecked(false);
      setSelectedRows(changedPages);
      if (tempRows.length > 0) {
        const oldDataRemove = findObjectDifferenceById(changedPages, tempRows);
        setSelectedRows([
          ...removeUniqueObjects(new Set(selectedRows), oldDataRemove),
        ]);

        const newDataToAdd = findObjectDifferenceById(tempRows, changedPages);
        setSelectedRows([
          ...addUniqueObjects(new Set(selectedRows), newDataToAdd),
        ]);
      } else {
        setSelectedRows(changedPages);
        addUniqueObjects(globalSelectedData, changedPages);
      }
    } else if (change === 0) {
      setChecked(false);
      setSelectedRows([]);
      // setSelectedRows([...removeUniqueObjects(new Set(selectedRows), data)]);
    } else if (CompareJumbledArrays(changedPages, tempRows)) {
      setSelectedRows(changedPages);
    }

    //Set checked state based on selected rows
    if (tempRows.length === data.length) {
      setChecked(true);
      setSelectedRows(tempRows);
    } else if (tempRows.length > 0 && tempRows.length < 12) {
      setChecked(false);
      setSelectedRows(tempRows);
    } else if (tempRows.length === 0) {
      setChecked(false);
    }
  }, [currentPage, data, globalSelectedData]);

  const onSelectionChange = (e: any) => {
    const newSelectedRows = e.value as IdentifiableObject[];

    const newSelectedIds = new Set(newSelectedRows.map((obj) => obj.id));

    // Iterate over the global Set and see which items (from the current page) are missing from the new selection
    const itemsToRemove = data.filter((pageItem) => {
      // If the item was previously selected (is in the global set)
      // AND is NOT in the new selection array, it must be removed.
      return (
        hasById(globalSelectedData, pageItem) &&
        !newSelectedIds.has(pageItem.id)
      );
    });

    // b. Find items to ADD (Simple: everything in the new selection must be added)
    const itemsToAdd = newSelectedRows;

    // 2. Update the global Set
    removeUniqueObjects(globalSelectedData, itemsToRemove); // Remove unselected items
    addUniqueObjects(globalSelectedData, itemsToAdd); // Add newly selected items

    // 3. Update local state and total count
    setSelectedRows(newSelectedRows);
    // setGlobalSelectLimit(globalSelectedData.size);
  };

  const displayCount =
    globalSelectLimit > 0 ? globalSelectLimit : globalSelectedData.size;

  return (
    <main className="p-4">
      {
        <span className="text-gray-600 m-2 ">
          Selected:{" "}
          <span className="text-[#2563eb] font-bold">{displayCount}</span> rows
        </span>
      }
      <div className="rounded-xl overflow-hidden ">
        <DataTable
          dataKey={"id"}
          // onRowClick={(e) => handleRowClick(e)}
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
                Showing{" "}
                <b className="text-black">{(currentPage - 1) * pageSize + 1}</b>
                {" to "}
                <b className="text-black">{currentPage * pageSize}</b> of{" "}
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
