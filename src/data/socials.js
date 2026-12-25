import x from "../../assets/svg/social-x.svg?url";
import whatsapp from "../../assets/svg/social-whatsapp.svg?url";
import instagram from "../../assets/svg/social-instagram.svg?url";
import bale from "../../assets/svg/bale.svg?url";
import rubika from "../../assets/svg/rubika.svg?url";
import telegram from "../../assets/svg/telegram.svg?url";

export const phone = "989120295053";
export const displayPhone = ("0" + phone.slice(2)).replace(/\d/g, digit => "۰۱۲۳۴۵۶۷۸۹"[digit]);
export const socials = [
  { name: "ایکس", icon: x, url: "https://dizayn.ir" },
  { name: "واتساپ", icon: whatsapp, url: "https://wa.me/" + phone },
  { name: "اینستاگرام", icon: instagram, url: "https://dizayn.ir" },
];

export const footerSocials = [
  { name: "بله", icon: bale, url: "https://dizayn.ir" },
  { name: "روبیکا", icon: rubika, url: "https://dizayn.ir" },
  ...socials.filter(link => link.icon === instagram || link.icon === whatsapp),
  { name: "تلگرام", icon: telegram, url: "https://dizayn.ir" },
];
