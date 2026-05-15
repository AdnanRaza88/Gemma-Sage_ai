import { useState, useEffect } from "react";
import { useGetProfile, useUpdateProfile } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Loader2, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Settings() {
  const { data: profile } = useGetProfile();
  const updateProfile = useUpdateProfile();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    name: "",
    age: "",
    gender: "",
    learningStyle: "",
    preferredLanguage: "",
    activeMode: ""
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        name: profile.name || "",
        age: profile.age?.toString() || "",
        gender: profile.gender || "",
        learningStyle: profile.learningStyle || "",
        preferredLanguage: profile.preferredLanguage || "",
        activeMode: profile.activeMode || ""
      });
    }
  }, [profile]);

  const handleSave = () => {
    updateProfile.mutate({
      data: {
        ...formData,
        age: formData.age ? parseInt(formData.age) : null
      }
    }, {
      onSuccess: () => {
        toast({ title: "Settings updated", description: "Your profile has been saved." });
      }
    });
  };

  if (!profile) return null;

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8 pt-12 pb-24 space-y-8">
      <div>
        <h1 className="text-4xl font-serif font-bold mb-4">Profile Settings</h1>
        <p className="text-muted-foreground text-lg">Manage your identity and preferences.</p>
      </div>

      <div className="grid gap-8">
        <Card className="bg-card/40 backdrop-blur-md border-white/5">
          <CardHeader>
            <CardTitle className="font-serif text-xl">Identity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center gap-6">
              <Avatar className="w-24 h-24 border border-primary/30">
                <AvatarFallback className="text-2xl bg-primary/10 text-primary">{formData.name.charAt(0) || 'U'}</AvatarFallback>
              </Avatar>
              <div>
                <Button variant="outline" className="bg-background/50 border-white/10">Change Avatar</Button>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="bg-background/50 border-white/10" />
              </div>
              <div className="space-y-2">
                <Label>Age</Label>
                <Input type="number" value={formData.age} onChange={e => setFormData({...formData, age: e.target.value})} className="bg-background/50 border-white/10" />
              </div>
              <div className="space-y-2">
                <Label>Gender</Label>
                <Select value={formData.gender} onValueChange={v => setFormData({...formData, gender: v})}>
                  <SelectTrigger className="bg-background/50 border-white/10"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="non-binary">Non-binary</SelectItem>
                    <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/40 backdrop-blur-md border-white/5">
          <CardHeader>
            <CardTitle className="font-serif text-xl">Preferences</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Learning Style</Label>
                <Select value={formData.learningStyle} onValueChange={v => setFormData({...formData, learningStyle: v})}>
                  <SelectTrigger className="bg-background/50 border-white/10"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="visual">Visual</SelectItem>
                    <SelectItem value="auditory">Auditory</SelectItem>
                    <SelectItem value="reading">Reading/Writing</SelectItem>
                    <SelectItem value="kinesthetic">Kinesthetic</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Preferred Language</Label>
                <Select value={formData.preferredLanguage} onValueChange={v => setFormData({...formData, preferredLanguage: v})}>
                  <SelectTrigger className="bg-background/50 border-white/10"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="english">English</SelectItem>
                    <SelectItem value="spanish">Spanish</SelectItem>
                    <SelectItem value="french">French</SelectItem>
                    <SelectItem value="mandarin">Mandarin</SelectItem>
                    <SelectItem value="japanese">Japanese</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>Default Mode</Label>
                <Select value={formData.activeMode} onValueChange={v => setFormData({...formData, activeMode: v})}>
                  <SelectTrigger className="bg-background/50 border-white/10"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="learn">Learn (General)</SelectItem>
                    <SelectItem value="build">Build (Coding)</SelectItem>
                    <SelectItem value="kids">Kids (Playful)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-4">
          <Button variant="outline" className="border-white/10 bg-background/50" onClick={() => setFormData({ name: profile.name || "", age: profile.age?.toString() || "", gender: profile.gender || "", learningStyle: profile.learningStyle || "", preferredLanguage: profile.preferredLanguage || "", activeMode: profile.activeMode || "" })}>Cancel</Button>
          <Button onClick={handleSave} disabled={updateProfile.isPending}>
            {updateProfile.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Save Changes
          </Button>
        </div>
      </div>
    </div>
  );
}