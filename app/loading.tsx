import Spinner from "@/components/Spinner";
export default function Loading() {
  return <div className="flex justify-center py-24 text-primary"><Spinner label="Loading..." /></div>;
}