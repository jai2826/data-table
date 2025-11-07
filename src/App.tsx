import './stylesheets/App.css'
import "primereact/resources/themes/lara-light-cyan/theme.css";

import { PrimeReactProvider } from "primereact/api";
import MyDatatable from "./components/data-table";

function App() {
  return (
    <PrimeReactProvider>
      <MyDatatable />
    </PrimeReactProvider>
  );
}

export default App;
