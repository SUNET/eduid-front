import { faChevronDown, faChevronUp } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { bankIDApi } from "apis/eduidBankid";
import { eidasApi } from "apis/eduidEidas";
import { frejaeIDApi } from "apis/eduidFrejaeID";
import { oidceidApi } from "apis/eduidOidceid";
import signupApi from "apis/eduidSignup";
import CountryFlag from "components/Common/CountryFlag";
import { EduIDButton } from "components/Common/EduIDButton";
import { NotificationModal } from "components/Common/NotificationModal";
import { Splash } from "components/Common/Splash";
import { useAppDispatch, useAppSelector } from "eduid-hooks";
import { useState } from "react";
import { FormattedMessage } from "react-intl";
import { signupSlice } from "slices/Signup";
import BankIdFlag from "../../../img/flags/BankID_logo.svg";
import Eidas from "../../../img/flags/EU_trust_mark_logo_eIDAS.png";
import EuFlag from "../../../img/flags/EuFlag.svg";
import FrejaFlag from "../../../img/flags/FOvalIndigo.svg";
import GlobalFlag from "../../../img/flags/GlobalFlag.svg";
import SvFlag from "../../../img/flags/SvFlag.svg";
import { EmailForm } from "./SignupEmailForm";
import { ServiceInfo } from "./SignupInfo";
import { SignupStepIndicator } from "./SignupStepIndicator";

export function SignupEntry() {
  const [bankIDMfaRegister] = bankIDApi.useLazyBankIDMfaRegisterQuery();
  const [frejaMfaRegister] = eidasApi.useLazyFrejaMfaRegisterQuery();
  const [eidasMfaRegister] = eidasApi.useLazyEidasMfaRegisterQuery();
  const [frejaeIDMfaRegister] = frejaeIDApi.useLazyFrejaeIDMfaRegisterQuery();
  const [sverigeidMfaRegister] = oidceidApi.useLazyOidceidMfaRegisterQuery();
  const oidceid_service_url = useAppSelector((state) => state.config.oidceid_service_url);
  const external_mfa = useAppSelector((state) => state.signup.state?.external_mfa);
  const [isEditMode, setEditMode] = useState(false);
  const currentLocale = useAppSelector((state) => state.intl.locale);
  const regionNames = new Intl.DisplayNames([currentLocale], {
    type: "region",
  });
  const { isFetching } = signupApi.useFetchStateQuery();
  const [isLoading, setIsLoading] = useState(false);
  const [externalMfaRegister] = signupApi.useLazyExternalMfaRegisterQuery();
  const [externalMfaClear] = signupApi.useLazyExternalMfaClearQuery();
  const dispatch = useAppDispatch();
  const identity_collision = useAppSelector((state) => state.signup.identity_collision);
  const showModal = Boolean(identity_collision);

  const getCountryFlag = () => {
    if (external_mfa?.method === "eidas") {
      return <img className="flag-icon" height="24" alt="EU" src={EuFlag} />;
    }
    if (external_mfa?.country_code) {
      return (
        <CountryFlag
          className="flag-icon"
          aria-label={regionNames.of(external_mfa.country_code)}
          countryCode={external_mfa.country_code}
        />
      );
    }
    return <CountryFlag className="flag-icon" aria-label="SE" countryCode="SE" />;
  };

  const appNameDisplay: Record<string, string> = {
    freja_eid: "Freja eID",
    freja: "Freja",
    bankid: "BankID",
    eidas: "eIDAS",
    sverigeid: "SverigeID",
  };

  const handleExternalMfa = async (method: "bankid" | "freja" | "freja_eid" | "eidas" | "sverigeid") => {
    setIsLoading(true);
    const authenticateMap = {
      bankid: bankIDMfaRegister,
      freja: frejaMfaRegister,
      freja_eid: frejaeIDMfaRegister,
      eidas: eidasMfaRegister,
      sverigeid: sverigeidMfaRegister,
    };

    const response = await authenticateMap[method]();
    if (response.isSuccess && response.data.payload.location) {
      globalThis.location.assign(response.data.payload.location);
    } else {
      setIsLoading(false);
    }
  };

  const confirmCollision = async () => {
    if (identity_collision) {
      await externalMfaRegister({
        app_name: identity_collision.app_name,
        authn_id: identity_collision.authn_id,
        confirm_replace: true,
      });
      dispatch(signupSlice.actions.setIdentityCollision(undefined));
    }
  };

  const handleCancelCollision = async () => {
    await externalMfaClear();
    dispatch(signupSlice.actions.setIdentityCollision(undefined));
  };

  return (
    <div className="step-container">
      <section className="intro">
        <h1>
          <FormattedMessage
            id="entry.firstTitle"
            defaultMessage="Create eduID: Choose registration method"
            description="Signup first page title"
          />
        </h1>
        <ServiceInfo />
        <div className="lead">
          <p>
            <FormattedMessage
              id="entry.fastestWay"
              defaultMessage="The fastest way to register is with a digital ID, or you can register with your name and email address instead."
              description="Signup first page lead text"
            />
          </p>
        </div>
      </section>
      <Splash showChildren={!isFetching}>
        {external_mfa ? (
          <section className="external-mfa-registered">
            <h2>
              <FormattedMessage
                id="entry.externalHeading"
                defaultMessage="Your identity has been verified"
                description="external mfa registered heading"
              />
            </h2>
            <p>
              <FormattedMessage
                id="entry.externalDescription"
                defaultMessage="Your identity has been verified and your name has been saved. To complete your registration, please enter your email address below."
                description="external mfa registered description"
              />
            </p>

            <figure className="grid-container identity-summary">
              <div>{getCountryFlag()}</div>
              <div className="profile-grid-cell">
                <strong>
                  <strong>
                    {(external_mfa.method && appNameDisplay[external_mfa.method]) ??
                      external_mfa.method?.replaceAll("_", " ")}
                    &nbsp;
                    <FormattedMessage id="entry.verified" defaultMessage="identity" description="Verified identity" />
                  </strong>
                </strong>
              </div>
              {external_mfa.country_code && regionNames.of(external_mfa.country_code)}
              &nbsp;
              {external_mfa.date_of_birth ?? external_mfa.masked_nin}
            </figure>

            <EmailForm />
          </section>
        ) : (
          <section className="with-digital-id">
            <h2>
              <FormattedMessage
                id="entry.passkeyHeading"
                defaultMessage="With a digital ID"
                description="passkey heading"
              />
            </h2>
            <p>
              <FormattedMessage
                id="entry.use"
                defaultMessage="Use BankID, Freja, SverigeID, Freja eID or eIDAS to register. Your name and identity will be verified automatically."
              />
            </p>
            <p className="help-text">
              <FormattedMessage
                id="entry.digital"
                defaultMessage="Read more about how to register with a digital ID in {howDigitalIDWork}."
                description="digital ID help text"
                values={{
                  howDigitalIDWork: (
                    <a href="/help#loginPasskeyHeading" target="_blank" rel="noreferrer">
                      <FormattedMessage
                        id="common.eduidHelp"
                        description="digital ID help text link"
                        defaultMessage="eduID Help"
                      />
                    </a>
                  ),
                }}
              />
            </p>
            <section className="digital-id-option">
              <div>
                <div className="flex-column">
                  <img height="35" className="circle-icon" alt="Sweden" src={SvFlag} />
                  <div>
                    <span>
                      <strong>
                        <FormattedMessage
                          id="entry.swedishTitle"
                          description="swedish id title"
                          defaultMessage="Swedish ID"
                        />
                      </strong>
                    </span>
                    <p className="help-text">
                      <FormattedMessage
                        id="entry.swedish"
                        description="swedish id help text"
                        defaultMessage="Requires a Swedish personal identity number or coordination number."
                      />
                    </p>
                  </div>
                </div>
                <div className="buttons">
                  <EduIDButton
                    buttonstyle="primary sm icon normal-case"
                    id="signup-bankid"
                    disabled={isLoading}
                    onClick={() => handleExternalMfa("bankid")}
                  >
                    <img className="circle-icon bankid-icon" height="24" alt="" src={BankIdFlag} />
                    <span>BankID</span>
                  </EduIDButton>
                  <EduIDButton
                    buttonstyle="primary sm icon normal-case"
                    id="signup-freja"
                    disabled={isLoading}
                    onClick={() => handleExternalMfa("freja")}
                  >
                    <img className="circle-icon freja" height="24" alt="" src={FrejaFlag} />
                    <span>Freja+</span>
                  </EduIDButton>
                  {oidceid_service_url && (
                    <EduIDButton
                      buttonstyle="primary sm icon normal-case"
                      id="signup-sverigeid"
                      disabled={isLoading}
                      onClick={() => handleExternalMfa("sverigeid")}
                    >
                      <img className="circle-icon sverigeid-icon" height="24" alt="" src={SvFlag} />
                      <span>SverigeID</span>
                    </EduIDButton>
                  )}
                </div>
              </div>
              <div>
                <div className="flex-column">
                  <img height="35" className="circle-icon" alt="EU" src={EuFlag} />
                  <div>
                    <span>
                      <strong>
                        <FormattedMessage id="common.euCitizen" description="EU title" defaultMessage="EU citizen" />
                      </strong>
                    </span>
                    <p className="help-text">
                      <FormattedMessage
                        id="entry.eu"
                        description="item EU help text"
                        defaultMessage=" Verify with your country's electronic ID via eIDAS."
                      />
                    </p>
                  </div>
                </div>
                <div className="buttons">
                  <EduIDButton
                    buttonstyle="primary sm icon normal-case"
                    id="signup-eidas"
                    disabled={isLoading}
                    onClick={() => handleExternalMfa("eidas")}
                  >
                    <img className="circle-icon" height="24" alt="" src={Eidas} />
                    <span>eIDAS</span>
                  </EduIDButton>
                </div>
              </div>
              <div>
                <div className="flex-column">
                  <img height="35" className="circle-icon" alt="World" src={GlobalFlag} />
                  <div>
                    <span>
                      <strong>
                        <FormattedMessage
                          id="common.mostCountries"
                          description="global title"
                          defaultMessage="Most countries"
                        />
                      </strong>
                    </span>
                    <p className="help-text">
                      <FormattedMessage
                        id="entry.global"
                        description="global help text"
                        defaultMessage="Verify with a passport or national ID card via Freja eID+."
                      />
                    </p>
                  </div>
                </div>

                <div className="buttons">
                  <EduIDButton
                    buttonstyle="primary sm icon normal-case"
                    id="signup-freja-eid"
                    disabled={isLoading}
                    onClick={() => handleExternalMfa("freja_eid")}
                  >
                    <img className="circle-icon" height="24" alt="" src={FrejaFlag} />
                    <span>Freja eID</span>
                  </EduIDButton>
                </div>
              </div>
            </section>
          </section>
        )}

        {!external_mfa && (
          <>
            <div className="or-container">
              <div className="line"></div>
              <span>
                <FormattedMessage
                  id="entry.alternative"
                  defaultMessage="or register another way"
                  description="Alternative signup option"
                />
              </span>
              <div className="line"></div>
            </div>

            <section className="personal-data" id="register-with-name">
              <div className="heading">
                <h2>
                  <FormattedMessage
                    id="entry.name"
                    description="With name and email"
                    defaultMessage="With name and email"
                  />
                </h2>
                <EduIDButton buttonstyle="secondary sm txt-toggle-btn" onClick={() => setEditMode(!isEditMode)}>
                  {isEditMode ? (
                    <>
                      <FormattedMessage id="entry.button" description="hide form button" defaultMessage="hide form" />
                      &nbsp;
                      <FontAwesomeIcon icon={faChevronUp} />
                    </>
                  ) : (
                    <>
                      <FormattedMessage
                        id="entry.showButton"
                        description="show form button"
                        defaultMessage="show form"
                      />
                      &nbsp;
                      <FontAwesomeIcon icon={faChevronDown} />
                    </>
                  )}
                </EduIDButton>
              </div>
              <p>
                <FormattedMessage
                  id="entry.email"
                  description="Signup with email explanation"
                  defaultMessage={`Use an email address you have access to, as it will need to be confirmed by a received code. Once you have created an eduID you will be able to log in and
                             verify your identity. `}
                />
              </p>
              {isEditMode && (
                <div className="edit-data">
                  <EmailForm />
                </div>
              )}
            </section>
          </>
        )}
      </Splash>
      <NotificationModal
        id="account-collision-modal"
        title={
          <FormattedMessage
            id="entry.heading"
            defaultMessage="Identity already registered"
            description="Collision dialog heading"
          />
        }
        mainText={
          <FormattedMessage
            id="entry.description"
            defaultMessage="This identity already belongs to an eduID account. Do you want to create a new account with it anyway? Your verified identity will be moved to the new account."
            description="Collision dialog description"
          />
        }
        showModal={showModal}
        closeModal={() => handleCancelCollision()}
        acceptModal={() => confirmCollision()}
        acceptButtonText={
          <FormattedMessage
            id="entry.collisionButton"
            defaultMessage="Continue with new account"
            description="Collision dialog confirm button"
          />
        }
      />
      <SignupStepIndicator currentStep={1} />
    </div>
  );
}
