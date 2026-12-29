import "../css/chemicalculator.css"
import PeriodicTable from "~/src/chemistry/components/periodic_table";
import MolarMassCalculator from "~/src/chemistry/components/molar_mass_calculator";
import ReactionBalancer from "~/src/chemistry/components/reaction_balancer";

export default function Chemicalculator() {
  return <>
    <PeriodicTable />
    <MolarMassCalculator />
    <ReactionBalancer />
  </>
}