import { useState, useEffect } from "react";
import { api } from "@/api/client";
import ChildSelector from "../components/home/ChildSelector";
import TodayOverview from "../components/home/TodayOverview";
import DailyCareLogForm from "../components/home/DailyCareLogForm";
import AlertsUpcoming from "../components/home/AlertsUpcoming";
import AddChildDialog from "../components/AddChildDialog";
import { Heart } from "lucide-react";

export default function Home() {
  const [children, setChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState(null);
  const [medications, setMedications] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [courtDates, setCourtDates] = useState([]);
  const [contactVisits, setContactVisits] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadChildren = async () => {
    const data = await api.entities.Child.list("-created_date");
    setChildren(data);
    if (data.length > 0 && !selectedChildId) {
      setSelectedChildId(data[0].id);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadChildren();
  }, []);

  useEffect(() => {
    if (!selectedChildId) return;
    const loadChildData = async () => {
      const [meds, appts, courts, visits] = await Promise.all([
        api.entities.Medication.filter({ child_id: selectedChildId }),
        api.entities.HealthAppointment.filter({ child_id: selectedChildId }),
        api.entities.CourtDate.filter({ child_id: selectedChildId }),
        api.entities.ContactVisit.filter({ child_id: selectedChildId }),
      ]);
      setMedications(meds);
      setAppointments(appts);
      setCourtDates(courts);
      setContactVisits(visits);
    };
    loadChildData();
  }, [selectedChildId]);

  const selectedChild = children.find((c) => c.id === selectedChildId);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (children.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] px-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
          <Heart className="w-8 h-8 text-primary" />
        </div>
        <h2 className="text-xl font-bold text-foreground mb-2 font-merriweather">Welcome to KinCare</h2>
        <p className="text-sm text-muted-foreground mb-6 max-w-xs">
          Every child in care deserves a record that travels with them. Start by adding a child to your care.
        </p>
        <AddChildDialog onChildAdded={loadChildren} childCount={children.length} />
        <p className="text-[10px] text-muted-foreground mt-8">
          © 2026 Every Voice Proprietary Limited (ABN 37 696 098 218)
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-4">
      {/* Child selector with add button */}
      <div className="flex items-center justify-between px-4 pt-3">
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Children in Care
        </h2>
        <AddChildDialog onChildAdded={loadChildren} childCount={children.length} />
      </div>
      
      <ChildSelector
        children={children}
        selectedChildId={selectedChildId}
        onSelectChild={setSelectedChildId}
      />

      {selectedChild && (
        <>
          <TodayOverview
            child={selectedChild}
            medications={medications}
            appointments={appointments}
            courtDates={courtDates}
            contactVisits={contactVisits}
          />
          {/* No onLogSaved callback: nothing on this screen renders daily logs,
              so there is nothing to refresh after one is saved. */}
          <DailyCareLogForm childId={selectedChildId} />
          <AlertsUpcoming
            courtDates={courtDates}
            appointments={appointments}
            medications={medications}
            contactVisits={contactVisits}
          />
        </>
      )}
    </div>
  );
}