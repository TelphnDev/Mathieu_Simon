<?php
	/** 
    * Classe d'accès aux données de type singleton
    * qui utilise les services de la classe PDO
    */

   class Connexion{   	
	//Attribut statique
        private static PDO | null $connexion = null ;

        // Liste des alias de tables utilisée
        public static $tables = array(
            "stand" => "fdlc_stand",
            "exposant" => "fdlc_exposant",
            "exposer" => "fdlc_exposer",
            "personne" => "fdlc_personne",
            "hall" => "fdlc_hall",
            "import" => "fdlc_import",
            "ecrire" => "fdlc_ecrire",
            "editeur" => "fdlc_editeur",
            "evenement" => "fdlc_evenement",
            "lieu" => "fdlc_lieu",
            "livre" => "fdlc_livre",
            "presenter" => "fdlc_presenter",
            "specialite" => "fdlc_specialite",
            "typelieu" => "fdlc_typelieu",
            "typeexposant" => "fdlc_typeexposant",
            "annonce" => "fdlc_annonce",
            "compte" => "fdlc_compte",
            "role" => "fdlc_role",
            "permission" => "fdlc_permission",
            "journal" => "fdlc_journal",
            "typeevenement" => "fdlc_typeevenement",
            "genre" => "fdlc_genre",
            "invite" => "fdlc_invite",
            "PersonneExposantExposer" => "fdlc_PersonneExposantExposer",
            "PersonneExposantExposerLieu" => "fdlc_PersonneExposantExposerLieu",
            "LivreEditeurPersonneExposant" => "fdlc_LivreEditeurPersonneExposant",
            "PersonneComplete" => "fdlc_PersonneComplete",
            "EvenementLieuAnimateur" => "fdlc_EvenementLieuAnimateur",
            "EvenementProgramme" => "fdlc_EvenementProgramme",
            "EvenementPersonne" => "fdlc_EvenementPersonne",
            "EvenementLivre" => "fdlc_EvenementLivre"
         ) ;

        /**
        * Méthode statique qui renvoie l'unique instance de Connexion
        **/
        public static function getInstance()
        {
            $serveur = 'mysql:host=localhost:3306;';
            $bdd = 'dbname=lyceecam_1';   		
            $user = 'lyceecam' ; 
            $mdp = '' /* mot de passe retire du depot public : a renseigner localement */ ;

            if(!self::$connexion){
                try {
                    self::$connexion = new PDO($serveur.$bdd, $user, $mdp); 
                    self::$connexion->query("SET CHARACTER SET utf8");
                } catch (PDOException $e) {
                        error_log( $e->getMessage() ) ;
                        throw new Exception("Erreur à la connexion \n" . $e->getMessage());
                }
            }
            return self::$connexion;
        }
     }   
?>
