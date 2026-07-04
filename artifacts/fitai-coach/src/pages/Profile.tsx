import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Edit2, Save, User as UserIcon } from "lucide-react";
import { useGetUserProfile, useUpdateUserProfile, UserProfileUpdateFitnessGoal, UserProfileUpdateFitnessLevel } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";

const profileSchema = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters"),
  age: z.coerce.number().min(13).max(120),
  gender: z.string(),
  heightCm: z.coerce.number().min(50).max(300),
  weightKg: z.coerce.number().min(20).max(400),
  fitnessGoal: z.nativeEnum(UserProfileUpdateFitnessGoal),
  fitnessLevel: z.nativeEnum(UserProfileUpdateFitnessLevel),
  existingInjuries: z.string().optional(),
  availableEquipment: z.string().optional(),
  preferredWorkoutDurationMin: z.coerce.number().min(15).max(180),
});

export function Profile() {
  const { data: profile, isLoading } = useGetUserProfile();
  const updateProfile = useUpdateUserProfile();
  const { toast } = useToast();
  
  const [isEditing, setIsEditing] = useState(false);

  const form = useForm({
    resolver: zodResolver(profileSchema),
    values: {
      fullName: profile?.fullName || "",
      age: profile?.age || 25,
      gender: profile?.gender || "",
      heightCm: profile?.heightCm || 175,
      weightKg: profile?.weightKg || 70,
      fitnessGoal: (profile?.fitnessGoal as any) || "general_fitness",
      fitnessLevel: (profile?.fitnessLevel as any) || "beginner",
      existingInjuries: profile?.existingInjuries || "",
      availableEquipment: profile?.availableEquipment || "",
      preferredWorkoutDurationMin: profile?.preferredWorkoutDurationMin || 45,
    }
  });

  if (isLoading) return <div className="animate-pulse h-64 bg-muted rounded-xl" />;

  const onSubmit = (data: z.infer<typeof profileSchema>) => {
    updateProfile.mutate(
      { data },
      {
        onSuccess: () => {
          toast({ title: "Profile updated successfully" });
          setIsEditing(false);
          queryClient.invalidateQueries({ queryKey: ["/api/users/profile"] });
        },
        onError: () => {
          toast({ title: "Update failed", variant: "destructive" });
        }
      }
    );
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Athlete Profile</h1>
          <p className="text-muted-foreground mt-1">Manage your body metrics and goals.</p>
        </div>
        <Button 
          variant={isEditing ? "outline" : "default"} 
          onClick={() => isEditing ? setIsEditing(false) : setIsEditing(true)}
          data-testid="button-toggle-edit"
        >
          {isEditing ? "Cancel" : <><Edit2 className="w-4 h-4 mr-2" /> Edit Profile</>}
        </Button>
      </div>

      <Card>
        <CardContent className="p-6 sm:p-10">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              
              <div className="grid md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold border-b pb-2 flex items-center gap-2">
                    <UserIcon className="w-5 h-5 text-primary" /> Personal Info
                  </h3>
                  <FormField control={form.control} name="fullName" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name</FormLabel>
                      <FormControl><Input {...field} disabled={!isEditing} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="age" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Age</FormLabel>
                        <FormControl><Input type="number" {...field} disabled={!isEditing} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="gender" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Gender</FormLabel>
                        <FormControl><Input {...field} disabled={!isEditing} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="heightCm" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Height (cm)</FormLabel>
                        <FormControl><Input type="number" {...field} disabled={!isEditing} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="weightKg" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Weight (kg)</FormLabel>
                        <FormControl><Input type="number" {...field} disabled={!isEditing} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </div>

                <div className="space-y-6">
                  <h3 className="text-lg font-semibold border-b pb-2 text-primary">Goals & Setup</h3>
                  
                  <FormField control={form.control} name="fitnessGoal" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Primary Goal</FormLabel>
                      <Select disabled={!isEditing} onValueChange={field.onChange} value={field.value}>
                        <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="weight_loss">Weight Loss</SelectItem>
                          <SelectItem value="muscle_gain">Muscle Gain</SelectItem>
                          <SelectItem value="strength_building">Strength Building</SelectItem>
                          <SelectItem value="flexibility">Flexibility</SelectItem>
                          <SelectItem value="general_fitness">General Fitness</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name="fitnessLevel" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fitness Level</FormLabel>
                      <Select disabled={!isEditing} onValueChange={field.onChange} value={field.value}>
                        <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="beginner">Beginner</SelectItem>
                          <SelectItem value="intermediate">Intermediate</SelectItem>
                          <SelectItem value="advanced">Advanced</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name="preferredWorkoutDurationMin" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preferred Duration (mins)</FormLabel>
                      <FormControl><Input type="number" {...field} disabled={!isEditing} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
              </div>

              <div className="space-y-6 border-t pt-8">
                <h3 className="text-lg font-semibold text-primary">Context</h3>
                <div className="grid md:grid-cols-2 gap-8">
                  <FormField control={form.control} name="availableEquipment" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Equipment Available</FormLabel>
                      <FormControl><Textarea {...field} disabled={!isEditing} className="min-h-[100px]" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="existingInjuries" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Injuries / Limitations</FormLabel>
                      <FormControl><Textarea {...field} disabled={!isEditing} className="min-h-[100px]" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
              </div>

              {isEditing && (
                <div className="flex justify-end pt-4">
                  <Button type="submit" disabled={updateProfile.isPending} size="lg" className="w-full sm:w-auto" data-testid="button-save-profile">
                    <Save className="w-4 h-4 mr-2" />
                    {updateProfile.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              )}
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
