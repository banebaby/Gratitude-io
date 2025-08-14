import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { User, Mail, Phone } from 'lucide-react';

interface TipperInfoProps {
  selectedAmount: number;
  onInfoSubmit: (info: { name: string; contact: string; contactType: 'email' | 'phone' }) => void;
  onBack: () => void;
}

export function TipperInfo({ selectedAmount, onInfoSubmit, onBack }: TipperInfoProps) {
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [contactType, setContactType] = useState<'email' | 'phone'>('email');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim() && contact.trim()) {
      onInfoSubmit({ 
        name: name.trim(), 
        contact: contact.trim(), 
        contactType 
      });
    }
  };

  const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const isValidPhone = (phone: string) => /^[\+]?[1-9][\d]{3,14}$/.test(phone.replace(/[\s\-\(\)]/g, ''));

  const isFormValid = () => {
    if (!name.trim() || !contact.trim()) return false;
    if (contactType === 'email') return isValidEmail(contact);
    return isValidPhone(contact);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-slate-800/60 backdrop-blur-lg border border-slate-700/50 rounded-2xl p-6 shadow-xl"
    >
      {/* Amount confirmation */}
      <div className="text-center mb-6">
        <div className="text-3xl font-bold bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent mb-2">
          ${selectedAmount.toFixed(2)}
        </div>
        <p className="text-slate-400">Almost there! Just need a few quick details</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Name field */}
        <div className="space-y-2">
          <Label htmlFor="tipper-name" className="text-slate-300 flex items-center gap-2">
            <User className="w-4 h-4" />
            Your name
          </Label>
          <Input
            id="tipper-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your first name"
            className="bg-slate-700/80 border-slate-600 text-white placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            required
          />
        </div>

        {/* Contact type selection */}
        <div className="space-y-2">
          <Label className="text-slate-300">Preferred contact method</Label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {setContactType('email'); setContact('');}}
              className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg transition-all duration-200 ${
                contactType === 'email' 
                  ? 'bg-emerald-600 text-white' 
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              <Mail className="w-4 h-4" />
              Email
            </button>
            <button
              type="button"
              onClick={() => {setContactType('phone'); setContact('');}}
              className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg transition-all duration-200 ${
                contactType === 'phone' 
                  ? 'bg-emerald-600 text-white' 
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              <Phone className="w-4 h-4" />
              Phone
            </button>
          </div>
        </div>

        {/* Contact field */}
        <div className="space-y-2">
          <Label htmlFor="contact" className="text-slate-300">
            {contactType === 'email' ? 'Email address' : 'Phone number'}
          </Label>
          <Input
            id="contact"
            type={contactType === 'email' ? 'email' : 'tel'}
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder={
              contactType === 'email' 
                ? 'your@email.com' 
                : '+1 (555) 123-4567'
            }
            className="bg-slate-700/80 border-slate-600 text-white placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            required
          />
        </div>

        {/* Action buttons */}
        <div className="flex gap-3 pt-4">
          <Button
            type="button"
            onClick={onBack}
            variant="outline"
            className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-700"
          >
            Back
          </Button>
          <Button
            type="submit"
            disabled={!isFormValid()}
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-700 disabled:text-slate-500"
          >
            Continue to Payment
          </Button>
        </div>
      </form>

      <p className="text-xs text-slate-500 mt-4 text-center">
        We'll only use this to confirm your tip was received
      </p>
    </motion.div>
  );
}